import { parseChipKey } from "../shared/calendar-format.js";

const DATE_FORMATS = [
  { dateStyle: "full" },
  { dateStyle: "long" },
  { dateStyle: "medium" },
  { day: "numeric", month: "long" },
  { day: "numeric", month: "short" },
];

function clean(text) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

// "January 1" must not match inside "January 12", nor "Buy" inside "Buyer".
function hasWhole(text, part) {
  const start = text.indexOf(part);
  const isWordAt = (index) => /[\p{L}\p{N}]/u.test(text[index] ?? "");

  if (!part || start < 0) return false;
  if (!isWordAt(start - 1) && !isWordAt(start + part.length)) return true;

  return hasWhole(text.slice(start + 1), part);
}

// The title has to be a whole part of the label, so "Call" does not match "Call mom".
function withoutTitle(label, title) {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const segment = new RegExp(`(?<=(?:^|[,:;.])\\s*)${escaped}(?=\\s*(?:$|[,;]|\\.(?:\\s|$)))`, "gu");
  const rest = label.replace(segment, "");

  return rest === label ? null : rest;
}

function saysDay(text, day, formats) {
  const date = new Date(`${day}T00:00:00Z`);
  const year = day.slice(0, 4);
  const otherYear = text.match(/\b(19|20)\d\d\b/g)?.every((found) => found !== year);

  return !otherYear && formats.some((format) => hasWhole(text, clean(format.format(date))));
}

function formatsFor(language) {
  const locale = Intl.DateTimeFormat.supportedLocalesOf(language || "en").at(0) ?? "en";

  // Calendar in plain "en" may still write the day first.
  const locales = locale.startsWith("en") ? [locale, "en-GB"] : [locale];

  return locales.flatMap((name) => DATE_FORMATS.map((options) => new Intl.DateTimeFormat(name, { ...options, timeZone: "UTC" })));
}

// Google hands out only one copy of a repeating task, so other copies match on the title when one list owns it.
function sameSeries(label, named) {
  const found = named.filter(([, task]) => withoutTitle(label, clean(task.title)) !== null);
  const longest = Math.max(0, ...found.map(([, task]) => task.title.length));
  const best = found.filter(([, task]) => task.title.length === longest);

  if (new Set(best.map(([, task]) => task.list)).size !== 1) return null;

  // An open copy, so a finished one does not fade the others.
  return (best.find(([, task]) => !task.done) ?? best[0])[0];
}

export function matchByTitle(chips, tasks, language) {
  const formats = formatsFor(language);
  const candidates = Object.entries(tasks).filter(([, task]) => task.title && task.due);

  const named = Object.entries(tasks).filter(([, task]) => task.title);

  return Object.fromEntries(chips.flatMap(({ key, text }) => {
    const label = clean(text);
    const found = candidates.filter(([, { title, due }]) => {
      // Dates and years inside the title say nothing about the day.
      const rest = withoutTitle(label, clean(title));

      return rest !== null && saysDay(rest, due, formats);
    });

    if (found.length === 1) return [[key, { id: found[0][0] }]];

    // Several copies on this day: their state still belongs to this day.
    if (found.length) {
      const twin = sameSeries(label, found);

      return twin ? [[key, { id: twin }]] : [];
    }

    // Timed blocks share their prefix with other things, so a title alone is not enough.
    const copy = parseChipKey(key)?.kind === "block" ? null : sameSeries(label, named);

    return copy ? [[key, { id: copy, isCopy: true }]] : [];
  }));
}
