import { isNumberFor, NUMBERS } from "../../shared/settings.js";
import { switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { settingRow, subRows } from "./setting-row.js";

const shortDay = (day) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
  .format(new Date(`${day}T00:00:00Z`));

function weekChart(weeks) {
  const most = Math.max(...weeks.map(({ count }) => count), 1);
  const bars = weeks.map(({ start, count }, index) => {
    const label = `Week of ${shortDay(start)}: ${count} done`;
    const bar = element("i");
    // Only this week and the best one carry a number, so the chart stays quiet.
    const isNamed = index === weeks.length - 1 || count === most;

    bar.style.height = `${(count / most) * 100}%`;

    return element("li", { title: label, "aria-label": label },
      element("b", { text: isNamed && count ? String(count) : "" }), element("span", {}, bar),
      element("small", { text: index % 3 === 2 ? shortDay(start) : "" }));
  });

  return element("ol", { class: "chart", "aria-label": "Tasks finished each week, last 12 weeks" }, ...bars);
}

function listSplit(lists, settings, byList) {
  const most = Math.max(...Object.values(byList), 1);
  const rows = lists.filter(({ id }) => byList[id]).sort((one, other) => byList[other.id] - byList[one.id]).map(({ id, title }) => {
    const bar = element("i");

    bar.style.width = `${(byList[id] / most) * 100}%`;
    bar.style.background = settings.lists[id]?.colour ?? "";

    return element("li", {}, element("span", { text: title }), element("span", { class: "track" }, bar),
      element("b", { text: String(byList[id]) }));
  });

  return rows.length > 0 && element("ul", { class: "split", "aria-label": "Finished by list, last 12 weeks" }, ...rows);
}

function goalMeter(done, goal) {
  const bar = element("i");

  bar.style.width = `${Math.min(done / goal, 1) * 100}%`;

  return element("div", { class: "goal" }, element("p", { text: done >= goal ? `${done} done today, goal reached` : `${done} of ${goal} today` }),
    element("span", {}, bar));
}

export function progressSection({ settings, lists, progress }, actions) {
  const goal = element("input", {
    type: "number", class: "field", min: NUMBERS.dailyGoal[0], max: NUMBERS.dailyGoal[1], value: String(settings.dailyGoal),
    "data-focus": "dailyGoal", "aria-label": "Tasks a day",
    onchange: (event) => {
      const value = Number(event.target.value);

      if (isNumberFor("dailyGoal", value)) actions.change({ dailyGoal: value });
      else event.target.value = String(settings.dailyGoal);
    },
  });
  const toggle = switchControl({
    id: "showProgress", label: "Count finished tasks", isOn: settings.showProgress,
    onChange: (showProgress) => actions.change({ showProgress }),
  });

  return [
    settingRow("Count finished tasks", "Today’s and this week’s count in the toolbar menu, and the charts below", toggle),
    subRows(settings.showProgress,
      settingRow("Daily goal", settings.dailyGoal ? "Tasks a day; 0 turns the goal off" : "No goal set; type a number of tasks a day", goal),
      settings.dailyGoal > 0 && goalMeter(progress.today, settings.dailyGoal),
      weekChart(progress.weeks),
      listSplit(lists, settings, progress.byList),
      element("small", { class: "dim", text: "Last 12 weeks. A repeating task counts once, and deleted tasks drop out." })),
  ];
}
