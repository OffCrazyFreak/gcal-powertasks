// Everything that depends on how Calendar labels tasks lives here, so a change on Google's side is fixed in one file.
export const CHIP_KEY_ATTRIBUTE = "data-eventid";
export const EVENT_CHIP = "[data-eventchip]";
export const CHIP = `:is(${EVENT_CHIP}, ${EVENT_CHIP} [${CHIP_KEY_ATTRIBUTE}])`;
export const DETAILS_MARK = "data-powertasks-details";
// The shown view's key is in capitals, unlike the entries of the view menu.
export const MONTH_VIEW = '[data-viewkey^="MONTH"]';
// Schedule and search results list entries in rows grouped by date.
export const SCHEDULE_ROW = '[role="rowgroup"][data-datekey]';
// Another Google account opened beside the first has an address such as /u/1/.
export const isFurtherAccount = (pathname) => /\/u\/[1-9]\d*\//.test(pathname);
export const FILL = '[style*="background-color"]';
export const LINE = '[style*="border-color"]';

// Colours are applied where Calendar sets its own inline, so a chip without that cannot be painted.
export function canPaint(element) {
  const painted = `${FILL}, ${LINE}`;

  return element.matches(painted) || Boolean(element.querySelector(painted));
}

const TASK_PREFIX = "tasks_";
const DEADLINE_PREFIX = "tasks_/dl_";
const BLOCK_PREFIX = "ttb_";

// Calendar's own summaries, such as "tasks_rollover_view", read as plain words; task ids are random.
const SUMMARY_ID = /^[a-z]+(_[a-z]+)+$/;
const PRINTABLE = /^[\x21-\x7e]{4,}$/;

export function parseChipKey(key) {
  if (key?.startsWith(DEADLINE_PREFIX)) return { id: key.slice(DEADLINE_PREFIX.length), kind: "deadline" };
  if (key?.startsWith(BLOCK_PREFIX)) return { id: key.slice(BLOCK_PREFIX.length), kind: "block" };
  if (!key?.startsWith(TASK_PREFIX)) return null;

  const id = key.slice(TASK_PREFIX.length);

  return !id || SUMMARY_ID.test(id) ? null : { id, kind: "task" };
}

export function decodeId(id) {
  try {
    return atob(id.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    return "";
  }
}

export function webIdFrom(webViewLink) {
  if (!URL.canParse(webViewLink)) return "";

  return new URL(webViewLink).pathname.match(/^\/task\/([^/]+)/)?.[1] ?? "";
}

export function idForms(apiId, webId) {
  const forms = [apiId, decodeId(apiId), webId].filter((form) => form && PRINTABLE.test(form));

  return [...new Set(forms)];
}

export function findTask(chipId, tasksByForm) {
  // Calendar writes some ids as base64 of "<id> <owner>".
  const candidates = [chipId, ...decodeId(chipId).split(" ").slice(0, 1)];

  return candidates.map((candidate) => tasksByForm.get(candidate)).find(Boolean);
}

// Some chip ids encode "<id> <owner email>"; the owner never leaves the page.
export function shareableKey(key) {
  const id = parseChipKey(key)?.id ?? key;
  const decoded = decodeId(id);
  const isEncoded = /^[\x20-\x7e]+$/.test(decoded) && /[ @]/.test(decoded);
  const [first] = (isEncoded ? decoded : id).split(" ");

  if (!isEncoded && !id.includes("@")) return key;

  return `${key.slice(0, key.length - id.length)}${first.includes("@") ? "" : first} (owner removed)`;
}

function quote(value) {
  const escaped = value.replace(/["\\\x00-\x1f\x7f]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `);

  return `"${escaped}"`;
}

export function chipSelector(keys) {
  const matches = keys.map((key) => `[${CHIP_KEY_ATTRIBUTE}=${quote(key)}]`);

  return `${CHIP}:is(${matches.join(",")}):not([${DETAILS_MARK}] *)`;
}

// Only the grid views show task chips; settings, the event editor and the year view give null.
export function viewedDay(pathname, today) {
  const found = pathname.match(/\/r(?:\/(day|week|month|agenda|customday|customweek)(?:\/(\d{4})\/(\d+)\/(\d+))?)?\/?$/);

  if (!found) return null;

  const [, view = "default", year, month, day] = found;
  const date = year ? [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-") : today;

  return { view, date };
}
