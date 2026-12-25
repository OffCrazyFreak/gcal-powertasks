// The home page: one screen with the store button on the left and an animated tour on the right.
import { CHROME, EDGE, FIREFOX, FIREFOX_IS_LIVE } from "./home/stores.js";
import { head, SITE } from "./legal.js";

// Filled in by bundle.py from the home folder.
const PARTS = { style: "", script: "" };

const SITE_NAME = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"PowerTasks","url":"${SITE}/"}</script>`;

// Asked for early, so the words do not jump when the fonts arrive.
const FONTS = ["figtree", "gabarito"].map((font) => `<link rel="preload" href="/${font}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n");

// The shapes of design/icon.py.
const LOGO = `<svg viewBox="5 5 118 118" fill="none" stroke-width="18" stroke-linecap="round" aria-hidden="true">
<path stroke="#4285f4" d="M76.94 15.7A50 50 0 0 1 112.3 51.06"/><path stroke="#34a853" d="M112.3 76.94A50 50 0 0 1 76.94 112.3"/>
<path stroke="#fbbc04" d="M51.06 112.3A50 50 0 0 1 15.7 76.94"/><path stroke="#ea4335" d="M15.7 51.06A50 50 0 0 1 51.06 15.7"/>
<path stroke="#4285f4" stroke-width="16" stroke-linejoin="round" d="M40 66 57 83 89 47"/></svg>`;

const PUZZLE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 11h-1V7a2 2 0 0 0-2-2h-4V4a2.5 2.5 0 0 0-5 0v1H4a2 2 0 0 0-2 2v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0V22H17a2 2 0 0 0 2-2v-4h1a2.5 2.5 0 0 0 0-5z"/></svg>';

const GITHUB_MARK = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>';

const BROWSERS = [
  ["Chrome", CHROME],
  ["Edge", EDGE],
  ["Firefox", FIREFOX_IS_LIVE ? FIREFOX : null],
  ["Brave", CHROME],
  ["Opera", CHROME],
  ["Vivaldi", CHROME],
];

function browserLink([name, store]) {
  const face = `<img src="/logos/${name.toLowerCase()}.svg" alt="" width="32" height="32"><span>${name}</span>`;

  return store ? `<li><a class="browser" href="${store}">${face}</a></li>` : `<li><span class="browser soon">${face}<small>in review</small></span></li>`;
}

// Read by people without JavaScript, who see no tour.
const FEATURES = [
  "A colour for every task list, or for a single task",
  "Unfinished tasks move to today, with a preview and Undo",
  "Four levels of priority",
  "Flags on missed deadlines, with the days since",
  "Today's tasks and search in the toolbar menu",
  "Tasks added from any page by right-click",
  "A side panel beside any website",
  "Solid, faded or outlined tasks, and hiding of finished ones",
];

// Google's review needs the home page to say why it asks for data, so the .why line stays in plain sight.
// The button starts as the Chrome one and store-button.js fits it to the browser. All stores stay listed.
export const HOME_PAGE = `<!doctype html>
<html lang="en">
<head>
${head("PowerTasks: colour Google Tasks in Google Calendar", "/", PARTS.style)}
${FONTS}
${SITE_NAME}
</head>
<body>
<canvas id="backdrop" aria-hidden="true"></canvas>
<main class="page">
<a class="github" href="https://github.com/OffCrazyFreak/gcal-powertasks">${GITHUB_MARK}<span>GitHub</span></a>
<div class="intro">
<h1 class="brand">${LOGO}PowerTasks</h1>
<p class="lead">Colour your Google Calendar tasks by list, and carry unfinished ones to today. A free browser extension.</p>
<a class="get" id="get" href="${CHROME}">${PUZZLE}<span>Add to Chrome</span></a>
<button class="get" id="share" type="button" hidden>Send to my computer</button>
<p class="note" id="note" role="status"></p>
<ul class="browsers" aria-label="All browsers">${BROWSERS.map(browserLink).join("")}</ul>
<p class="why">It asks for your Google Tasks to colour, move and edit them, and for Google Drive only if you sync settings.</p>
</div>
<noscript><style>.tour{display:none}</style><ul class="features">${FEATURES.map((feature) => `<li>${feature}</li>`).join("")}</ul></noscript>
<section class="tour" aria-roledescription="carousel" aria-label="What PowerTasks does">
<div class="tabs" role="tablist" aria-label="Features" id="tabs"></div>
<div role="tabpanel" id="panel" aria-live="off" tabindex="0">
<div class="caption" id="caption"></div>
<div class="stage" id="stage" aria-hidden="true"></div>
</div>
</section>
<footer class="foot"><a href="/privacy">Privacy policy</a> <a href="/terms">Terms of use</a></footer>
</main>
<script type="module">${PARTS.script}</script>
</body>
</html>`;
