import { decodeId, webIdFrom } from "./calendar-format.js";
import { shiftDay } from "./dates.js";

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

// Repeating tasks stay: moving one could shift its whole series.
export function planMoves({ tasks, toolLists, lists, settings }) {
  const toolListsById = new Map(toolLists.map((list) => [list.id, list]));

  return tasks.flatMap((task) => {
    const list = restListFor(toolListsById.get(task.taskListId), lists);
    const isMovable = list && settings.lists[list.id]?.move !== false && !task.recurrenceRule && !task.completed;

    if (!isMovable || !task.scheduledDate) return [];

    return [{
      id: task.id,
      webId: webIdFrom(task.link),
      list: list.id,
      title: task.title ?? "",
      from: task.scheduledDate,
      time: task.scheduledTime ?? "",
      deadline: task.deadlineDate ?? "",
    }];
  });
}
