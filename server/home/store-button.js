const CHROME = "https://chromewebstore.google.com/detail/bgibfkohcdmbiebpfpmjljkenimbklod";
const EDGE = "https://microsoftedge.microsoft.com/addons/detail/hnebejfhdmbknnllnhlhfikfhncopilj";
const FIREFOX = "https://addons.mozilla.org/en-US/firefox/addon/powertasks/";
// Switch to true once Mozilla has approved the listing.
const FIREFOX_IS_LIVE = false;
// The versions named in extension/manifest.json.
const OLDEST = { chrome: 140, firefox: 142 };
const RUNS_IN = `Chrome, Edge, Brave, Opera and Vivaldi${FIREFOX_IS_LIVE ? ", Firefox and Zen" : ""}`;

const LOOKS = {
  chrome: { text: "Add to Chrome", href: CHROME },
  brave: { text: "Add to Brave", href: CHROME, note: "Opens the Chrome Web Store, which Brave installs from." },
  opera: { text: "Add to Opera", href: CHROME, note: "Opens the Chrome Web Store, which Opera installs from." },
  edge: { text: "Add to Edge", href: EDGE },
  firefox: FIREFOX_IS_LIVE
    ? { text: "Add to Firefox", href: FIREFOX }
    : { text: "Firefox version in review", note: `Mozilla is checking it. Until then it runs in ${RUNS_IN}.` },
  safari: { text: "Not available for Safari", note: `It runs in ${RUNS_IN} on a computer.` },
  mobile: { text: "Send to my computer", isShare: true, note: "PowerTasks runs in desktop browsers. Send yourself the link." },
  unknown: { text: "Get it for Chrome", href: CHROME, note: "Using another browser? Pick it below." },
};

// Vivaldi names itself Chrome and Zen names itself Firefox, so they get those buttons.
export function detectBrowser(agent, { touchPoints = 0, isBrave = false } = {}) {
  const isTabletAsMac = agent.includes("Macintosh") && touchPoints > 1;

  if (isTabletAsMac || /Android|iPhone|iPad|iPod|Mobile|CriOS|FxiOS|EdgiOS/.test(agent)) return { id: "mobile" };

  const firefox = agent.match(/Firefox\/(\d+)/);

  if (firefox) return { id: "firefox", isOld: Number(firefox[1]) < OLDEST.firefox };

  const chrome = agent.match(/Chrome\/(\d+)/);

  if (chrome && !agent.includes("SamsungBrowser")) {
    const id = agent.includes("Edg/") ? "edge" : agent.includes("OPR/") ? "opera" : isBrave ? "brave" : "chrome";

    return { id, isOld: Number(chrome[1]) < OLDEST.chrome };
  }

  return { id: /Version\/[\d.]+.*Safari\//.test(agent) ? "safari" : "unknown" };
}

export function buttonFor({ id, isOld }) {
  const look = LOOKS[id];

  if (!isOld || !look.href) return look;

  return { ...look, note: id === "firefox" ? `Update Firefox first: PowerTasks needs version ${OLDEST.firefox} or newer.` : "Update your browser first. This version is too old for PowerTasks." };
}

async function sendLink(note) {
  const url = "https://powertasks.app/";

  try {
    if (navigator.share) return await navigator.share({ title: "PowerTasks", url });

    await navigator.clipboard.writeText(url);
    note.textContent = "Link copied. Open it on your computer.";
  } catch (error) {
    if (error.name !== "AbortError") note.textContent = "Open powertasks.app on your computer.";
  }
}

export function setUpStoreButton() {
  const [link, share, note] = ["get", "share", "note"].map((id) => document.getElementById(id));
  const found = detectBrowser(navigator.userAgent, { touchPoints: navigator.maxTouchPoints, isBrave: Boolean(navigator.brave) });
  const { text, href, isShare, note: words = "" } = buttonFor(found);

  link.querySelector("span").textContent = text;
  note.textContent = words;
  link.hidden = Boolean(isShare);
  share.hidden = !isShare;
  if (href) link.href = href;
  else link.removeAttribute("href");
  share.addEventListener("click", () => sendLink(note));

  if (FIREFOX_IS_LIVE) document.getElementById("firefox").innerHTML = `<a href="${FIREFOX}">Firefox, Zen</a>`;
}
