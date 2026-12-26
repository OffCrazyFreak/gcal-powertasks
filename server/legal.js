// The public terms and privacy pages, and what every page shares. WHO and CONTACT are filled in when the server is bundled.
import { FONTS, LOGO } from "./brand.js";

const READING_SCRIPT = "";
const LEGAL_STYLE = "";
const UPDATED = "2026-12-25";
export const WHO = "CONTROLLER-NAME-TO-BE-SET, Croatia";
export const CONTACT = "CONTACT-ADDRESS-TO-BE-SET";

export const SITE = "https://powertasks.app";
const SUMMARIES = {
  "/": "Colour Google Tasks by list in Google Calendar. Set priorities, flag missed deadlines, search tasks and move unfinished work to today with a preview and Undo.",
  "/privacy-policy": "How PowerTasks uses Google Tasks and optional Drive sync, what stays in your browser and how to remove your data or revoke access.",
  "/terms-of-use": "Read the PowerTasks terms of use, including how moving, editing, syncing and deleting Google Tasks work and when you can undo changes.",
  "/uninstalled": "What stays in Google Tasks after you remove PowerTasks and how to disconnect your account.",
};

const IMAGE_ALT = "PowerTasks showing four colour-coded Google Tasks with priorities and the Move to today button";

const STYLE = ":root{color-scheme:light dark}body{font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem}"
  + "img{max-width:100%;height:auto;border-radius:12px}";

// `path` is the page's own address, so search engines keep one copy of each.
export function head(title, path, style = STYLE) {
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${SUMMARIES[path]}">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" type="image/png" href="/icon.png?v=2">
${path === "/uninstalled" ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:site_name" content="PowerTasks">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${SUMMARIES[path]}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/shot.png?v=3">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${IMAGE_ALT}">
<meta name="twitter:image" content="${SITE}/shot.png?v=3">
<meta name="twitter:image:alt" content="${IMAGE_ALT}">
<meta name="twitter:card" content="summary_large_image">
<style>${style}</style>`;
}

function shell(title, path, body) {
  const legal = path === "/terms-of-use" || path === "/privacy-policy";
  const navigation = legal
    ? `<nav><a class="brand" href="/">${LOGO}PowerTasks</a>
<div><a href="/privacy-policy"${path === "/privacy-policy" ? ' aria-current="page"' : ""}>Privacy policy</a>
<a href="/terms-of-use"${path === "/terms-of-use" ? ' aria-current="page"' : ""}>Terms of use</a></div></nav>`
    : `<p><a href="/">PowerTasks</a> · <a href="/terms-of-use">Terms of use</a> · <a href="/privacy-policy">Privacy policy</a></p>`;

  return `<!doctype html>
<html lang="en">
<head>
${head(title, path, legal ? LEGAL_STYLE : STYLE)}${legal ? FONTS : ""}
</head>
<body>
${legal ? '<canvas id="backdrop" aria-hidden="true"></canvas>' : ""}
${navigation}
${legal ? "<main>" : ""}
${body}
<h2>Contact</h2>
<p>${WHO}. ${CONTACT}</p>
${legal ? `</main><script type="module">${READING_SCRIPT}</script>` : ""}
</body>
</html>`;
}

function page(title, path, body) {
  return shell(`PowerTasks: ${title}`, path, `<h1>${title}</h1>\n<p>Last updated ${UPDATED}.</p>\n${body}`);
}

export const TERMS_PAGE = page("Terms of use", "/terms-of-use", `
<p><strong>In short.</strong> PowerTasks is free and offered as it is. It can add, change, move and delete your tasks. Check your tasks yourself and do not rely on it for anything where a mistake would cost you.</p>
<h2>Accepting these terms</h2>
<p>These terms apply to the extension, the sign-in server, the optional Google script and these pages. By continuing to sign in, or by using PowerTasks, you accept them; you can view, save and print them first. If you do not agree, do not use it, and uninstall the extension. You can stop at any time: uninstall PowerTasks and remove its access in your Google account.</p>
<p>The <a href="/privacy-policy">privacy policy</a> explains what happens to your data. It informs you and is not part of these terms.</p>
<h2>The service</h2>
<p>PowerTasks is a free, non-commercial project run by one private person. There is no payment, no advertising and no promise of support.</p>
<p>PowerTasks is not made, endorsed or supported by Google. Google Calendar, Google Tasks and Google Drive are trademarks of Google LLC. Other names and logos belong to their owners. Google's own terms still apply when you use its services through PowerTasks.</p>
<p>You may use PowerTasks to organise your own tasks. The source code is under the Business Source License 1.1, which says what you may copy, change and share. These terms do not take away those rights.</p>
<h2>No warranty</h2>
<p>PowerTasks is provided "as is" and "as available". To the fullest extent the law allows, there is no warranty of any kind, express or implied. We do not promise that it is accurate, secure, uninterrupted, free of errors or fit for a particular purpose, or that it will keep working.</p>
<p>It depends on Google Calendar, Google Tasks, Google Drive, Cloudflare and your browser, which can change or stop at any time. Everyone who uses one-click sign-in shares Google's daily limit, so moving tasks can stop working until the next day.</p>
<h2>Your tasks are your responsibility</h2>
<ul>
<li>PowerTasks may move, fail to move or wrongly move tasks, lose or change a task's time, colour a task wrongly or hide it. It cannot put a lost time back.</li>
<li>You can undo a move until midnight, and your last bulk change until the next one or until you close the browser. Disconnecting, signing in again or an update can end Undo sooner. Deleting, adding and setting a deadline have no Undo.</li>
<li>Deleting a task removes it for good. If someone assigned it to you in Google Docs or Google Chat, it is deleted there too.</li>
<li>Restarting a repeating task removes its earlier copies for good. Once restarting is switched on, every move can do this without asking again. Synced or imported settings can switch it on.</li>
<li>Importing settings replaces the ones you have. When you first switch sync on, settings already in your Google Drive replace the ones here. After that, newer settings replace older ones in both places.</li>
<li>Priorities and task colours are kept only by PowerTasks. You lose them if you remove it without syncing or exporting them first.</li>
<li>If you switch it on, PowerTasks also changes the end time of a calendar event you are editing.</li>
<li>The optional Google script runs in your own Google account, under your control, with no preview and no Undo. Removing the extension does not stop it.</li>
<li>Do not use PowerTasks as your only reminder of deadlines, appointments, medication, payments or anything else that matters.</li>
<li>Check your tasks, keep your own copy of anything important, and switch off any feature you do not want.</li>
<li>You are responsible for your Google account, your device and any Google client of your own that you connect.</li>
</ul>
<h2>Limitation of liability</h2>
<p>PowerTasks is free. As far as the law allows, the author and contributors are not liable for loss caused by ordinary negligence. This includes moved, changed or lost tasks, and missed deadlines, appointments or payments. It also includes lost profit, business, time or opportunity, and other indirect loss. You use PowerTasks at your own risk.</p>
<p>Some liability cannot be excluded by law, and these terms do not try to. This includes damage caused intentionally or by gross negligence, death or personal injury, product liability law and data protection law. Rights you have as a consumer stay untouched.</p>
<p>If your own conduct contributes to damage, for example by ignoring the warnings on this page, compensation is reduced accordingly, as the law provides.</p>
<h2>Misuse</h2>
<p>Do not use PowerTasks or its server unlawfully, to attack or overload it, or to reach other people's data. If you do, or otherwise break these terms and cause damage, you answer for it under the general rules of law. We may stop or limit the service at any time, for example if a service it needs changes, costs become too high or it is misused. We give notice where we reasonably can, and block misuse immediately.</p>
<h2>Changes</h2>
<p>We may change these terms when PowerTasks, the law or a service it depends on changes. If a change matters to you, PowerTasks shows you a note before it applies. Changes never apply to earlier events. The date above shows the latest version. If you do not agree with a change, stop using PowerTasks.</p>
<h2>Law and disputes</h2>
<p>Croatian law applies, without taking away any protection that the mandatory law of the country where you live gives you. Which court decides follows the law on jurisdiction. If part of these terms is invalid, the rest still applies.</p>`);

export const PRIVACY_PAGE = page("Privacy policy", "/privacy-policy", `
<p><strong>In short.</strong> Your tasks stay in your browser and at Google. We do not receive or keep your tasks, and we run no database of users. If you switch settings sync on, your settings (no task titles) are also kept in your own Google Drive.</p>
<h2>Who is responsible</h2>
<p>The controller is the person named under Contact below.</p>
<h2>What the extension uses</h2>
<p>Your Google Tasks lists and tasks (titles, dates, times, deadlines, whether they are done), the priorities you set in PowerTasks, when you add a task by right-click the text you selected and the address of the link or page you clicked on (saved in the task’s notes only if you leave that box ticked; Firefox asks first), the task chips on the Google Calendar page, your PowerTasks settings, your Google sign-in tokens, a Google client ID and secret if you enter your own, and notes such as your last move or change, so you can undo it, and the day a moved task started. Your tasks stay in your browser, and so do your settings unless you switch sync on (below). Sign-in codes and tokens pass through our server as described below; we do not store them.</p>
<p>The extension talks to Google's services, to read your tasks, to add, complete, move or delete tasks and set deadlines when you ask, to change the day of unfinished ones when you ask or switch on daily moving, and, unless you use your own Google client, to our sign-in server. When you remove the extension, your browser opens a page on our site.</p>
<h2>The sign-in server</h2>
<p>If you sign in without your own Google client, Google's one-time code or renewal token passes through our server, which hands the sign-in answer back to the extension, adds the app's secret, forwards the request to Google and returns the answer. The server is written to store and log none of it. Cloudflare, which hosts the server and these pages for us, processes your IP address and request details to deliver and protect them, under its <a href="https://www.cloudflare.com/cloudflare-customer-dpa/">data processing addendum</a>.</p>
<p>You do not have to give us any data, but without the sign-in data the server cannot sign you in.</p>
<p>The legal basis is providing the service you ask for (Article 6(1)(b) GDPR), and for security and abuse protection our legitimate interest (Article 6(1)(f) GDPR).</p>
<h2>Settings sync, if you switch it on</h2>
<p>PowerTasks then asks for one more permission and keeps one file in a hidden app folder in your own Google Drive: your settings, list colours, and the colours and priorities of single tasks, with the ids of those lists and tasks. It holds no task titles. It cannot see anything else in your Drive, and we receive none of it. The legal basis is providing the service you ask for (Article 6(1)(b) GDPR). To delete the file, open <a href="https://drive.google.com/drive/settings">Drive's settings</a>, Manage apps, and delete PowerTasks' hidden data.</p>
<h2>The optional Google script</h2>
<p>If you set up the nightly script, it runs in your own Google account. It keeps your client details and renewal token there, plus the title and time of a task whose move is not yet checked, and its logs can show task titles. We receive none of it.</p>
<h2>If you write to us</h2>
<p>We use your address and message only to reply (legitimate interest in answering you, Article 6(1)(f) GDPR). Cloudflare forwards our email and Google hosts the mailbox.</p>
<h2>Who else is involved</h2>
<p>Google, which holds your tasks and account under its own <a href="https://policies.google.com/privacy">privacy policy</a>, and Cloudflare, which processes request and email data for us as described in its <a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a>. Both are US companies, so data may be processed outside the European Economic Area, under the EU-US Data Privacy Framework or the European Commission's standard contractual clauses (see the policies above).</p>
<h2>How it is protected</h2>
<p>Data travels over encrypted connections (HTTPS). Your sign-in and copies of your tasks are kept in the extension's own storage in your browser, which websites cannot read.</p>
<h2>Website visits</h2>
<p>The extension has no analytics. Our website uses Cloudflare Web Analytics, which counts page visits without cookies and is not loaded for visitors from the European Economic Area, the United Kingdom or Switzerland. The legal basis is our legitimate interest in knowing whether the site is used (Article 6(1)(f) GDPR).</p>
<h2>What we never do</h2>
<p>No ads and no cookies. We never sell your data, we share it only as this page describes, and we do not see your tasks. PowerTasks' use of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements. We do not use Google Workspace API data to develop, improve or train AI or machine learning models.</p>
<h2>How long, and removing it</h2>
<p>Data in your browser stays until you uninstall the extension or clear its data; the synced settings file in your Drive stays until you delete it. If you remove its access, it deletes its saved copies of your tasks and lists when it next renews its sign-in, usually within an hour of use, and keeps your colours and settings. Remove PowerTasks' access under <a href="https://myaccount.google.com/permissions">your Google account's connections</a>. We keep nothing to delete, apart from any email you send us, which we keep only as long as needed to answer it.</p>
<h2>Your rights</h2>
<p>Under the GDPR you may ask for access to, correction or deletion of personal data we hold about you, to restrict its use, or to receive it in a portable form. Write to the contact below. You may also complain to the Croatian data protection agency (<a href="https://azop.hr">AZOP</a>) or to the authority where you live.</p>
<p><strong>You may object at any time to processing based on our legitimate interest.</strong></p>`);

export const UNINSTALLED_PAGE = page("Removed from your browser", "/uninstalled", `
<p>PowerTasks and everything it saved in this browser are gone. Your tasks stay in Google Tasks as they are now. If an open Calendar tab still looks coloured, reload it.</p>
<p>These live outside your browser, so removing the extension cannot reach them:</p>
<ul>
<li>The synced settings file, only if you switched sync on. In <a href="https://drive.google.com/drive/settings">Drive's settings</a>, under Manage apps, delete PowerTasks' hidden data.</li>
<li>Your permission for PowerTasks to read and change Google Tasks. Remove it under <a href="https://myaccount.google.com/connections">your Google Account's connections</a>.</li>
<li>The nightly Google script, only if you set it up yourself. Open <a href="https://script.google.com/home">Apps Script</a> and delete the project, or its trigger.</li>
</ul>`);
