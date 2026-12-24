// Where entries go once some of Calendar's are hidden.
const overlaps = (start, end, other) => start < other.end - 0.01 && other.start < end - 0.01;

// All-day and month rows: each entry takes the highest row that is free across its days.
export function packRows(entries) {
  const rows = [];
  const order = [...entries.keys()].sort((a, b) => entries[a].row - entries[b].row || entries[a].start - entries[b].start);
  const packed = [];

  for (const index of order) {
    const entry = entries[index];
    let row = 0;

    while (rows[row]?.some((other) => overlaps(entry.start, entry.end, other))) row += 1;
    (rows[row] ??= []).push(entry);
    packed[index] = row;
  }

  return packed;
}

function clusters(events) {
  const found = [];
  let end = -Infinity;

  for (const event of [...events].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (event.start >= end) found.push([]);
    found.at(-1).push(event);
    end = Math.max(end, event.end);
  }

  return found;
}

// Timed events of one day: a group that loses a member shares the width among the rest.
// Returns the new place of each event it moves, as shares of the day's width.
export function packColumns(events) {
  const places = new Map();

  for (const group of clusters(events)) {
    if (!group.some((event) => event.isHidden)) continue;

    for (const part of clusters(group.filter((event) => !event.isHidden))) {
      const ends = [];
      const columns = part.map((event) => {
        let column = ends.findIndex((end) => end <= event.start);

        if (column < 0) column = ends.length;
        ends[column] = event.end;

        return column;
      });

      part.forEach((event, index) => places.set(event.id, { left: columns[index] / ends.length, width: 1 / ends.length }));
    }
  }

  return places;
}
