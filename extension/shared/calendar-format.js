// Everything that depends on how Calendar labels tasks lives here, so a change on Google's side is fixed in one file.
export const CHIP_KEY_ATTRIBUTE = "data-eventid";
export const EVENT_CHIP = "[data-eventchip]";
export const CHIP = `:is(${EVENT_CHIP}, ${EVENT_CHIP} [${CHIP_KEY_ATTRIBUTE}])`;
export const DETAILS_MARK = "data-powertasks-details";
// The start and end fields of the full event editor.
export const EDITOR_FIELDS = { startDate: "#xStDaIn", startTime: "#xStTiIn", endDate: "#xEnDaIn", endTime: "#xEnTiIn" };
export const PAST_MARK = "data-powertasks-past";
// A text that is sliding.
export const CUT_MARK = "data-powertasks-cut";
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

// Everything with a chip that is not a task: events, birthdays and the like.
export const isEventKey = (key) => Boolean(key) && !key.startsWith(TASK_PREFIX) && !key.startsWith(BLOCK_PREFIX);

// The chips of events and birthdays, told apart from tasks by their id.
export const EVERY_EVENT = `${EVENT_CHIP}[${CHIP_KEY_ATTRIBUTE}]:not([${CHIP_KEY_ATTRIBUTE}^="tasks_"],[${CHIP_KEY_ATTRIBUTE}^="ttb_"])`;
// Timed blocks, which have a height, are left out: their titles wrap and must not be held to one line.
export const EVENT_ONLY = `${EVERY_EVENT}:not([style*="height"])`;
export const isBirthdayKey = (key) => key.startsWith("bday");
// Calendar's top bar, and the date heading in it.
export const BANNER = 'header[role="banner"]';
export const BANNER_HEADING = '[role="heading"]';
// The box around a task's name, inside the chip's button. Icons are spans too, but hold no span.
// Month view puts the tick in this box as well, so the name is always its last child.
export const TITLE_BOX = '[role="button"] > span:has(> span)';
export const TITLE_CONTENT = '[role="button"] > span > span';
export const nameIn = (chip) => chip.querySelector(TITLE_BOX)?.lastElementChild ?? null;
// A sliding text has a negative indent, which shortens its scroll width, so that is added back.
export const isCut = (node) => node.clientWidth > 0
  && node.scrollWidth - (parseFloat(getComputedStyle(node).textIndent) || 0) > node.clientWidth + 1;
// A timed block has no name box: its title, time and place are spans, and any of them can be cut.
export function cutTextsIn(chip) {
  const name = nameIn(chip);
  // A wrapped line cannot slide as one, so only single lines of a block count.
  const texts = name ? [name] : [...chip.querySelectorAll(':scope [aria-hidden="true"] span')]
    .filter((span) => getComputedStyle(span).whiteSpace === "nowrap");

  return texts.filter(isCut);
}
// Anything Calendar stacks in an all-day or month row, "2 more" included.
export const STACKED_ENTRY = "[data-stacked-layout-chip-container]";
// The column of one day in day and week views.
export const DAY_COLUMN = '[role="gridcell"][data-datekey]';
// Delete boxes and the like offer choices; a task's own popup never does.
export const QUESTION_FIELD = '[role="radio"], input[type="radio"]';
// Stacked entries sit on rows of 1em, by percent of the week; timed ones by pixels.
export const isStackedInPlace = ({ style }) => style.top.endsWith("em") && [style.left, style.width].every((value) => Number.isFinite(parseFloat(value)));
export const isTimed = ({ style }) => style.height.endsWith("px");

// Calendar numbers its day cells as (year - 1970) * 512 + month * 32 + day.
export function dayFromKey(dateKey) {
  const key = Number(dateKey);
  const parts = [1970 + Math.floor(key / 512), Math.floor((key % 512) / 32), key % 32];

  return parts.map((part) => String(part).padStart(2, "0")).join("-");
}

const CLOCK = /(\d{1,2})(?::(\d{2}))?(?:\s?([ap])\.?m(?![a-z])\.?)?/.source;
const TIME_RANGE = new RegExp(`${CLOCK}\\s*(?:–|-|to)\\s*${CLOCK}`, "i");

function toMinutes(hour, minute = "0", half) {
  const hours = half ? (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0) : Number(hour);

  return hours * 60 + Number(minute);
}

// The end of "16:00 to 18:00" or "4 – 5:30pm" in minutes, or nothing when a single time or none is given.
export function endMinutes(text) {
  const range = text.match(TIME_RANGE);

  if (!range) return null;

  const [, fromHour, fromMinute, fromHalf, hour, minute, half] = range;

  // "Shifts 8-10" in a title is not a time.
  if (!minute && !half) return null;

  const ends = toMinutes(hour, minute, half);

  // Past midnight, it ends tomorrow.
  return ends < toMinutes(fromHour, fromMinute, fromHalf ?? half) ? ends + 24 * 60 : ends;
}

// An event of an earlier day is over; one of today only once its end time has passed.
export function isOver({ day, ends }, { today, minutes }, { keepTodayEvents = false } = {}) {
  if (day !== today) return day < today;

  return !keepTodayEvents && ends !== null && ends <= minutes;
}

// Google's editor and its read-only details card have different button bars.
const SAVE = /^(save|spremi|shrani|speichern|enregistrer|guardar|salva|salvar|opslaan|zapisz|保存|저장|сохранить)$/i;
const DEADLINE = /^(?:(?:add|edit|set|change|remove) (?:a )?)?deadline(?=$|[,:]|\s+\d)|(?<!\p{L})(rok|frist|scadenza|fecha límite|échéance|fälligkeitsdatum|data limite|termin ostateczny)(?!\p{L})|期限|마감|срок/iu;

export function editorControls(dialog) {
  let save;
  let hasDeadline = false;
  const controls = dialog.querySelectorAll('button,[role="button"],input,[role="combobox"],[role="textbox"],[tabindex]');

  for (const control of controls) {
    if (control.closest(".powertasks-row") || !control.getClientRects().length) continue;
    if (control.closest('[aria-hidden="true"]')) continue;
    if (control.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) === false) continue;
    const button = control.matches('button,[role="button"]');
    const labels = [control.getAttribute("aria-label"), control.getAttribute("data-tooltip"), control.title];
    if (button) labels.push(control.textContent.trim());
    if (button && labels.some((label) => label && SAVE.test(label))) save = control;
    if (control.matches(':disabled,[aria-disabled="true"]')) continue;
    if (labels.some((label) => label && DEADLINE.test(label))) hasDeadline = true;
  }
  return { save, hasDeadline };
}
