// Moves unfinished tasks to today every night, with the computer off. Setup is in README.md beside this file.
// It signs in with your own "AI-powered agent" Google client, because Apps Script's built-in one is refused.
// Free, provided "as is", with no warranty. It changes your tasks with no preview and no Undo, and REPEATING = "series"
// deletes earlier copies of repeating tasks for good. You run it in your own account and at your own risk, as far as
// the law allows. Terms: https://powertasks.app/terms-of-use
var MAX_AGE_DAYS = 30;
var MOVE_DEADLINE = false; // true shifts a deadline by as many days as the task moved.
var SKIP_LISTS = []; // List names that stay where they are, for example ["Hobbies"].
// Repeating tasks: "missed" moves the overdue copy, "series" restarts the repeat today (Google then
// removes its earlier copies for good, ticked ones too), "off" leaves them.
var REPEATING = "missed";

// Google's address for scripts that run with nobody there to confirm a change.
var TOOL_SERVER = "https://tasksmcp.googleapis.com/mcp/v1self";
var WRITE_GAP_MS = 2100; // Google allows 30 changes a minute.
var TIME_BUDGET_MS = 5 * 60 * 1000; // Apps Script stops a run at 6 minutes.
var SCOPE = "https://www.googleapis.com/auth/tasks";

// Step 1: run this and open the address it logs.
function setup() {
  var params = {
    client_id: property("GOOGLE_CLIENT_ID"), redirect_uri: redirectUri(), response_type: "code", scope: SCOPE,
    access_type: "offline", prompt: "consent",
    state: ScriptApp.newStateToken().withMethod("authCallback").withTimeout(600).createToken(),
  };
  var query = Object.keys(params).map(function (key) { return key + "=" + encodeURIComponent(params[key]); }).join("&");

  console.log("Add this redirect address to your Google client: " + redirectUri());
  console.log("Then open: https://accounts.google.com/o/oauth2/v2/auth?" + query);
}

function property(name) {
  var value = PropertiesService.getScriptProperties().getProperty(name);

  if (!value) throw new Error("Set the script property " + name + " first.");

  return value;
}

function redirectUri() {
  return "https://script.google.com/macros/d/" + ScriptApp.getScriptId() + "/usercallback";
}

function token(fields) {
  fields.client_id = property("GOOGLE_CLIENT_ID");
  fields.client_secret = property("GOOGLE_CLIENT_SECRET");
  var answer = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", { method: "post", payload: fields, muteHttpExceptions: true });
  var data = JSON.parse(answer.getContentText());

  if (data.error) throw new Error("Google sign-in failed: " + (data.error_description || data.error) + ". Run setup again.");

  return data;
}

// Google sends the browser back here after you allow the sign-in.
function authCallback(event) {
  var data = token({ grant_type: "authorization_code", code: event.parameter.code, redirect_uri: redirectUri() });

  PropertiesService.getScriptProperties().setProperty("REFRESH_TOKEN", data.refresh_token);
  ScriptApp.getProjectTriggers().forEach(function (trigger) { ScriptApp.deleteTrigger(trigger); });
  ScriptApp.newTrigger("moveUnfinished").timeBased().everyDays(1).atHour(3).create();

  return HtmlService.createHtmlOutput("Done. Unfinished tasks now move to today every night. You can close this tab.");
}

function callTool(accessToken, name, args) {
  var answer = UrlFetchApp.fetch(TOOL_SERVER, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json, text/event-stream" },
    payload: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: name, arguments: args } }),
    muteHttpExceptions: true,
  });
  var text = answer.getContentText();
  var failed = "Google Tasks answered " + answer.getResponseCode() + ".";
  var reply;

  try {
    reply = JSON.parse(text.slice(text.indexOf("{")));
  } catch (error) {
    // An error page is not an answer.
    throw new Error(failed);
  }
  if (reply.error || !reply.result) throw new Error((reply.error && reply.error.message) || failed);
  if (reply.result.isError) throw new Error(reply.result.content[0].text);

  return reply.result.structuredContent || JSON.parse(reply.result.content[0].text);
}

function day(offset) {
  var date = new Date();

  date.setDate(date.getDate() + offset);

  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

// The deadline, moved by the days between the old planned day and the new one.
function shifted(deadline, from, to) {
  var at = function (date) { return Date.parse(date + "T00:00:00Z"); };

  return new Date(at(deadline) + at(to) - at(from)).toISOString().slice(0, 10);
}

function stopForLostTime(task) {
  ScriptApp.getProjectTriggers().forEach(function (trigger) { ScriptApp.deleteTrigger(trigger); });
  throw new Error("Google changed the time of \"" + task.title + "\" (it was " + task.scheduledTime + "), so nightly moving is now off.");
}

// Tasks whose time is not yet verified. Older versions saved a single task.
function readPending() {
  var saved = PropertiesService.getScriptProperties().getProperty("PENDING");

  return saved ? [].concat(JSON.parse(saved)) : [];
}

function writePending(tasks) {
  var store = PropertiesService.getScriptProperties();

  if (tasks.length) store.setProperty("PENDING", JSON.stringify(tasks));
  else store.deleteProperty("PENDING");
}

function forgetPending(id) {
  writePending(readPending().filter(function (task) { return task.id !== id; }));
}

// A run cut off between changing a task and checking it is checked by the next one.
function checkInterrupted(accessToken) {
  readPending().forEach(function (task) {
    var current;

    try {
      var answer = callTool(accessToken, "get_task", { taskId: task.id });

      current = answer.task || answer;
    } catch (error) {
      console.log("Could not check \"" + task.title + "\": " + error.message);
      // Tried again for a week, so a deleted task does not stay for good.
      if (Date.now() - (task.at || 0) > 7 * 24 * 60 * 60 * 1000) forgetPending(task.id);

      return;
    }

    forgetPending(task.id);
    // Only a missing time counts, as a different one may be your own change.
    if (!current.scheduledTime && !current.deleted) stopForLostTime(task);
  });
}

function taskLists(accessToken) {
  var lists = [];
  var pageToken = "";

  do {
    var page = callTool(accessToken, "list_task_lists", pageToken ? { pageToken: pageToken } : {});

    lists = lists.concat(page.taskLists || []);
    pageToken = page.nextPageToken || "";
  } while (pageToken);

  return lists;
}

function skippedIds(accessToken) {
  var lists = taskLists(accessToken);

  return SKIP_LISTS.map(function (name) {
    var list = lists.filter(function (candidate) { return candidate.title === name; })[0];

    // A renamed list must not start moving without a word.
    if (!list) throw new Error("No list is called \"" + name + "\". Fix SKIP_LISTS; nothing was moved.");

    return list.id;
  });
}

// Google refuses a start outside the days of a repeat with several weekdays, and one past its end.
function canRestart(task, today) {
  var rule = task.recurrenceRule;

  if (!rule) return false;

  var days = (rule.weeklySchedule && rule.weeklySchedule.daysOfWeek) || [];
  var names = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  var weekday = names[new Date(today + "T00:00:00Z").getUTCDay()];

  return (days.length < 2 || days.indexOf(weekday) >= 0) && !(rule.endDate < today);
}

// Restarting a repeat replaces its earlier copies, so only the newest one is moved.
function restartRepeats(tasks, today) {
  var series = {};
  var key = function (task) { return JSON.stringify([task.taskListId, task.title, task.scheduledTime, task.recurrenceRule]); };

  tasks.forEach(function (task) {
    if (canRestart(task, today)) series[key(task)] = (series[key(task)] || []).concat(task);
  });

  // Two copies on one day may be two different repeats, so such copies are never restarted.
  var isAlone = function (task) {
    var dates = (series[key(task)] || []).map(function (copy) { return copy.scheduledDate; });

    return !canRestart(task, today) || dates.some(function (date, index) { return dates.indexOf(date) !== index; });
  };
  var isNewest = function (task) {
    return series[key(task)].every(function (copy) { return copy.scheduledDate <= task.scheduledDate; });
  };

  return tasks.filter(function (task) { return isAlone(task) || isNewest(task); }).map(function (task) {
    task.isSeries = !isAlone(task);

    return task;
  });
}

function moveOne(accessToken, task) {
  if (task.scheduledTime) {
    writePending(readPending().concat({ id: task.id, title: task.title, scheduledTime: task.scheduledTime, at: Date.now() }));
  }

  var change = { taskId: task.id, scheduledDate: day(0), timeZone: Session.getScriptTimeZone() };

  if (MOVE_DEADLINE && task.deadlineDate && task.scheduledDate) change.deadlineDate = shifted(task.deadlineDate, task.scheduledDate, day(0));

  if (task.isSeries) change.updateSeries = true;

  var answer = callTool(accessToken, "update_task", change);

  forgetPending(task.id);
  // Stop at the first lost time, rather than repeat it on every task.
  if (task.scheduledTime && (answer.task || answer).scheduledTime !== task.scheduledTime) stopForLostTime(task);
}

function moveUnfinished() {
  var accessToken = token({ grant_type: "refresh_token", refresh_token: property("REFRESH_TOKEN") }).access_token;
  checkInterrupted(accessToken);

  var skipped = skippedIds(accessToken);
  var filter = { timeFilter: { property: "SCHEDULED_TIME", startDate: day(-MAX_AGE_DAYS), endDate: day(-1) } };
  var tasks = [];
  var pageToken = "";

  do {
    var page = callTool(accessToken, "list_tasks", pageToken ? { filter: filter, pageToken: pageToken } : { filter: filter });

    tasks = tasks.concat(page.tasks || []);
    pageToken = page.nextPageToken || "";
  } while (pageToken);

  var moved = 0;
  var left = 0;
  var failures = [];
  var started = Date.now();

  tasks = tasks.filter(function (task) {
    return !task.completed && skipped.indexOf(task.taskListId) < 0 && !(task.recurrenceRule && REPEATING === "off");
  });
  if (REPEATING === "series") tasks = restartRepeats(tasks, day(0));

  tasks.forEach(function (task) {
    if (Date.now() - started > TIME_BUDGET_MS) {
      left += 1;

      return;
    }
    // Also after a refused task, which counts towards the limit all the same.
    if (moved + failures.length) Utilities.sleep(WRITE_GAP_MS);

    try {
      moveOne(accessToken, task);
      moved += 1;
    } catch (error) {
      if (/nightly moving is now off/.test(error.message)) throw error;
      // One task Google refuses must not hold back the rest.
      failures.push(task.title + ": " + error.message);
    }
  });
  console.log("Moved " + moved + " tasks to " + day(0));
  if (left) console.log(left + " tasks are left for the next night.");
  if (failures.length) throw new Error("These tasks did not move. " + failures.join("; "));
}
