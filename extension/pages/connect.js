const output = document.querySelector("#output");

async function show(type) {
  output.textContent = "Working...";

  const { lists, error } = await chrome.runtime.sendMessage({ type });

  output.textContent = error ?? lists.map((list) => `${list.title}: ${list.open} open`).join("\n");
}

document.querySelector("#connect").addEventListener("click", () => show("connect"));
show("summary");
