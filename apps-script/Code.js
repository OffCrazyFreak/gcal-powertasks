// Moves unfinished tasks to today every night, with the computer off. Setup is in README.md beside this file.
// It signs in with your own "AI-powered agent" Google client, because Apps Script's built-in one is refused.
var MAX_AGE_DAYS = 30;
var SKIP_LISTS = []; // List names that stay where they are, for example ["Hobbies"].

var TOOL_SERVER = "https://tasksmcp.googleapis.com/mcp/v1";
var SCOPE = "https://www.googleapis.com/auth/tasks";

function property(name) {
  var value = PropertiesService.getScriptProperties().getProperty(name);

  if (!value) throw new Error("Set the script property " + name + " first.");

  return value;
}

function redirectUri() {
  return "https://script.google.com/macros/d/" + ScriptApp.getScriptId() + "/usercallback";
}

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
  });
  var text = answer.getContentText();
  var reply = JSON.parse(text.slice(text.indexOf("{")));

  if (reply.error || reply.result.isError) throw new Error(reply.error ? reply.error.message : reply.result.content[0].text);

  return reply.result.structuredContent || JSON.parse(reply.result.content[0].text);
}

function day(offset) {
  var date = new Date();

  date.setDate(date.getDate() + offset);

  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function moveUnfinished() {
  var accessToken = token({ grant_type: "refresh_token", refresh_token: property("REFRESH_TOKEN") }).access_token;
  var skipped = (callTool(accessToken, "list_task_lists", {}).taskLists || [])
    .filter(function (list) { return SKIP_LISTS.indexOf(list.title) >= 0; })
    .map(function (list) { return list.id; });
  var filter = { timeFilter: { property: "SCHEDULED_TIME", startDate: day(-MAX_AGE_DAYS), endDate: day(-1) } };
  var tasks = [];
  var pageToken = "";

  do {
    var page = callTool(accessToken, "list_tasks", pageToken ? { filter: filter, pageToken: pageToken } : { filter: filter });

    tasks = tasks.concat(page.tasks || []);
    pageToken = page.nextPageToken || "";
  } while (pageToken);

  var moved = 0;

  tasks.forEach(function (task) {
    // Repeating tasks stay: moving one could shift its whole series.
    if (task.completed || task.recurrenceRule || skipped.indexOf(task.taskListId) >= 0) return;

    var answer = callTool(accessToken, "update_task", { taskId: task.id, scheduledDate: day(0) });
    var changed = answer.task || answer;

    moved += 1;
    // Stop at the first lost time, rather than repeat it on every task.
    if (task.scheduledTime && changed.scheduledTime !== task.scheduledTime) {
      ScriptApp.getProjectTriggers().forEach(function (trigger) { ScriptApp.deleteTrigger(trigger); });
      throw new Error("Google changed the time of \"" + task.title + "\" (it was " + task.scheduledTime + "), so nightly moving is now off.");
    }
  });
  console.log("Moved " + moved + " tasks to " + day(0));
}
