import { webIdFrom } from "../shared/calendar-format.js";
import { callTool } from "./tool-api.js";

// The tool server has its own task ids, so a task is found by its day and its web link.
export async function findToolTask({ due, webId }) {
  const filter = { timeFilter: { property: "SCHEDULED_TIME", startDate: due, endDate: due } };
  let pageToken = "";

  // Without a link, any task without one would match.
  if (!webId) throw new Error("This task cannot be told apart, so it was left as it is.");

  do {
    const page = await callTool("list_tasks", { filter, ...(pageToken && { pageToken }) });
    const found = (page.tasks ?? []).find(({ link }) => webIdFrom(link) === webId);

    if (found) return found;
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);

  throw new Error("Google did not find this task.");
}
