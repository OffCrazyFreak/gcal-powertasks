import { decodeId, webIdFrom } from "./calendar-format.js";
import { shiftDay } from "./dates.js";
import { restartRepeats } from "./repeat-plan.js";

export function moveWindow(today, maxAge) {
  return { startDate: shiftDay(today, -maxAge), endDate: shiftDay(today, -1) };
}

// The tool server has its own ids: a list id is the decoded REST id, except for the default list.
function restListFor(toolList, lists) {
  const byId = lists.find(({ id }) => decodeId(id) === toolList?.id);

  if (byId) return byId;

  // Two lists with one name cannot be told apart, so neither is moved on a guess.
  const byTitle = lists.filter(({ title }) => title === toolList?.title);

  return byTitle.length === 1 ? byTitle[0] : undefined;
}

// Each copy of a repeating task is a task of its own, moved alone unless the whole repeat restarts.
export function planMoves({ tasks, toolLists, lists, settings, today }) {
  const toolListsById = new Map(toolLists.map((list) => [list.id, list]));
  const open = tasks.filter((task) => !task.completed && task.scheduledDate
    && !(task.recurrenceRule && settings.repeating === "off"));

  return (settings.repeating === "series" ? restartRepeats(open, today) : open).flatMap((task) => {
    const list = restListFor(toolListsById.get(task.taskListId), lists);

    if (!list || settings.lists[list.id]?.move === false) return [];

    return [{
      id: task.id,
      webId: webIdFrom(task.link),
      list: list.id,
      title: task.title ?? "",
      from: task.scheduledDate,
      time: task.scheduledTime ?? "",
      deadline: task.deadlineDate ?? "",
      ...(task.isSeries && { isSeries: true }),
    }];
  });
}
