// The home page: one screen with the store button on the left and an animated tour on the right.
import { CONTACT, head, SITE, WHO } from "./legal.js";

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
<div class="intro">
<h1 class="brand">${LOGO}PowerTasks</h1>
<p class="lead">Colour your Google Calendar tasks by list, and carry unfinished ones to today. A free browser extension.</p>
<a class="get" id="get" href="https://chromewebstore.google.com/detail/bgibfkohcdmbiebpfpmjljkenimbklod">${PUZZLE}<span>Add to Chrome</span></a>
<button class="get" id="share" type="button" hidden>Send to my computer</button>
<p class="note" id="note" role="status"></p>
</div>
<noscript><style>.tour{display:none}</style><ul class="features">${FEATURES.map((feature) => `<li>${feature}</li>`).join("")}</ul></noscript>
<section class="tour" aria-roledescription="carousel" aria-label="What PowerTasks does">
<div class="controls"><button class="play" id="play" type="button"></button><div class="tabs" role="tablist" aria-label="Features" id="tabs"></div></div>
<div role="tabpanel" id="panel" aria-live="off" tabindex="0">
<div class="caption" id="caption"></div>
<div class="stage" id="stage" aria-hidden="true"></div>
</div>
</section>
<div class="more">
<ul class="links" aria-label="All downloads">
<li><a href="https://chromewebstore.google.com/detail/bgibfkohcdmbiebpfpmjljkenimbklod">Chrome, Brave, Opera, Vivaldi</a></li>
<li><a href="https://microsoftedge.microsoft.com/addons/detail/hnebejfhdmbknnllnhlhfikfhncopilj">Edge</a></li>
<li id="firefox">Firefox, in review</li>
<li><a href="https://github.com/OffCrazyFreak/gcal-powertasks">GitHub</a></li>
</ul>
<div class="fine">
<p>PowerTasks asks for access to your Google Tasks to show each task in its list's colour, to move unfinished tasks to today, and to add, change or delete tasks when you ask. If you switch settings sync on, it also asks to keep one settings file in a hidden folder of your Google Drive. Your task data goes only between your browser and Google. No ads and no analytics.</p>
<p class="legal"><a href="/privacy">Privacy policy</a> <a href="/terms">Terms of use</a> <span>Contact: ${WHO}. ${CONTACT}</span></p>
<p>An independent hobby project, not made, endorsed or supported by Google. Google Calendar, Google Tasks and Google Drive are trademarks of Google LLC.</p>
</div>
</div>
</main>
<script type="module">${PARTS.script}</script>
</body>
</html>`;
