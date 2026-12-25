// Made-up tasks only. The same ones stay on stage through every scene.
export const LISTS = { work: "Work", study: "Studies", home: "Home", hobby: "Hobbies" };

export const DAYS = [["Mon", 21], ["Tue", 22], ["Wed", 23], ["Thu", 24], ["Fri", 25]];

// The names and colours of extension/shared/priority.js, lowest first.
export const LEVELS = [["Low", "#0969da"], ["Medium", "#1a7f37"], ["High", "#bf8700"], ["Urgent", "#d1242f"]];

// day and row place a task in the week: day 3 is today, row stands for its time.
export const TASKS = {
  water: { title: "Water plants", list: "home", day: 0, row: 1, rank: 1 },
  guitar: { title: "Play guitar", list: "hobby", day: 1, row: 6, rank: 0 },
  draft: { title: "Review draft", list: "work", day: 1, row: 2, rank: 2 },
  essay: { title: "Submit essay", list: "study", day: 2, row: 0, rank: 3, lateDays: 3 },
  supplier: { title: "Call supplier", list: "work", day: 2, row: 4, rank: 1, lateDays: 1 },
  photos: { title: "Sort photos", list: "hobby", day: 3, row: 5, rank: 0 },
  groceries: { title: "Groceries", list: "home", day: 3, row: 3, rank: 2 },
  sprint: { title: "Plan sprint", list: "work", day: 4, row: 1 },
  notes: { title: "Read notes", list: "study", day: 4, row: 4 },
  bills: { title: "Pay the bills", list: "home", day: 0, row: 4, isDone: true },
  room: { title: "Book a room", list: "study", day: 1, row: 5, isDone: true },
  campsite: { title: "Book the campsite", list: "home" },
};

export const UNFINISHED = ["essay", "water", "draft", "supplier", "guitar"];
export const BY_TIME = ["essay", "water", "draft", "groceries", "supplier", "photos", "guitar"];
// Equal ones go by name, as in extension/shared/task-groups.js.
export const BY_PRIORITY = ["essay", "groceries", "draft", "supplier", "water", "guitar", "photos"];
