// The public terms and privacy pages. NAME and CONTACT are filled in when the server is bundled.
const UPDATED = "2026-12-25";
const WHO = "CONTROLLER-NAME-TO-BE-SET, Croatia";
const CONTACT = "CONTACT-ADDRESS-TO-BE-SET";

const SITE = "https://powertasks.app";
const SUMMARY = "PowerTasks colours Google Tasks in Google Calendar by task list and moves unfinished tasks to today. A free browser extension.";

const STYLE = ":root{color-scheme:light dark}body{font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem}"
  + "img{max-width:100%;height:auto;border-radius:12px}";

// `path` is the page's own address, so search engines keep one copy of each.
function head(title, path) {
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${SUMMARY}">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" type="image/png" href="/icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${SUMMARY}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/shot.png">
<meta name="twitter:card" content="summary_large_image">
<style>${STYLE}</style>`;
}

function shell(title, path, body, extra = "") {
  return `<!doctype html>
<html lang="en">
<head>
${head(title, path)}${extra}
</head>
<body>
<p><a href="/">PowerTasks</a> · <a href="/terms">Terms of use</a> · <a href="/privacy">Privacy policy</a></p>
${body}
<h2>Contact</h2>
<p>${WHO}. ${CONTACT}</p>
</body>
</html>`;
}

function page(title, path, body) {
  return shell(`PowerTasks: ${title}`, path, `<h1>${title}</h1>\n<p>Last updated ${UPDATED}.</p>\n${body}`);
}

const SITE_NAME = `\n<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"PowerTasks","url":"${SITE}/"}</script>`;

export const HOME_PAGE = shell("PowerTasks: colour Google Tasks in Google Calendar", "/", `
<h1>PowerTasks</h1>
<p>A free browser extension that colours your tasks in Google Calendar by task list and moves unfinished ones to today.</p>
<p><img src="/shot.png" width="1280" height="800" alt="A week in Google Calendar before and after PowerTasks: tasks take the colour of their list"></p>
<h2>Get it</h2>
<p><a href="https://chromewebstore.google.com/detail/bgibfkohcdmbiebpfpmjljkenimbklod">Chrome, Opera and Brave</a> · <a href="https://microsoftedge.microsoft.com/addons/detail/hnebejfhdmbknnllnhlhfikfhncopilj">Edge</a> · Firefox is in review. The source code is on <a href="https://github.com/OffCrazyFreak/gcal-powertasks">GitHub</a>.</p>
<h2>Move to today</h2>
<p>Unfinished tasks move to today with a preview and Undo, keeping their times. Repeating tasks move too.</p>
<p><img src="/move.gif" width="1200" height="380" alt="A week before and after unfinished tasks move to today"></p>
<h2>Long names</h2>
<p>A name that does not fit scrolls under the pointer.</p>
<p><img src="/names.gif" alt="A long task name scrolling inside its day column"></p>
<h2>Also</h2>
<ul>
<li>List colours, and a colour of its own for any single task.</li>
<li>Four priority levels, shown on tasks in Calendar.</li>
<li>A today view and search in the toolbar menu or side panel, changes to several tasks at once, and adding a task by right-click.</li>
<li>Flags on tasks past their deadline.</li>
<li>Solid, faded or outlined tasks, and hiding of finished tasks and past events.</li>
<li>Progress counts, and settings you can sync or export.</li>
</ul>
<h2>Your data</h2>
<p>PowerTasks asks for access to your Google Tasks to show each task in its list's colour, to move unfinished tasks to today, and to add, change or delete tasks when you ask. If you switch settings sync on, it also asks to keep one settings file in a hidden folder of your Google Drive. Your task data goes only between your browser and Google. No ads, and no analytics in the extension. See the <a href="/privacy">privacy policy</a>.</p>
<p>PowerTasks is an independent hobby project. It is not made, endorsed or supported by Google. Google Calendar, Google Tasks and Google Drive are trademarks of Google LLC.</p>`, SITE_NAME);

export const TERMS_PAGE = page("Terms of use", "/terms", `
<p><strong>In short.</strong> PowerTasks is free and offered as it is. It can add, change, move and delete your tasks. Check your tasks yourself and do not rely on it for anything where a mistake would cost you.</p>
<h2>Accepting these terms</h2>
<p>These terms apply to the extension, the sign-in server, the optional Google script and these pages. By continuing to sign in, or by using PowerTasks, you accept them; you can view, save and print them first. If you do not agree, do not use it, and uninstall the extension.</p>
<h2>The service</h2>
<p>PowerTasks is a free, non-commercial project run by one private person. There is no payment, no advertising and no promise of support.</p>
<p>You may use PowerTasks to organise your own tasks. The source code is under the Business Source License 1.1, which says what you may copy, change and share. These terms do not take away those rights.</p>
<h2>No warranty</h2>
<p>To the fullest extent the law allows, PowerTasks is provided "as is" and "as available", without any warranty or guarantee of any kind, express or implied, including that it is accurate, secure, uninterrupted, free of errors, fit for a particular purpose, or that it will keep working. It depends on Google Calendar, Google Tasks, Cloudflare and your browser, which can change or stop at any time.</p>
<h2>Your tasks are your responsibility</h2>
<ul>
<li>PowerTasks may move, fail to move or wrongly move tasks, lose or change a task's time, colour a task wrongly or hide it. Undo exists only for a limited time and does not cover everything.</li>
<li>Deleting a task removes it for good, and restarting a repeating task removes its earlier copies for good. Undo cannot bring them back. If you choose to restart repeats, the daily move does this without asking again.</li>
<li>The optional Google script runs in your own Google account, under your control, with no preview and no Undo.</li>
<li>Do not use PowerTasks as your only reminder of deadlines, appointments, medication, payments or anything else that matters.</li>
<li>Check your tasks, keep your own copy of anything important, and switch off any feature you do not want.</li>
<li>You are responsible for your Google account, your device and any Google client of your own that you connect.</li>
</ul>
<h2>Limitation of liability</h2>
<p>PowerTasks is free. As far as the law allows, the author and anyone who helps with PowerTasks are not liable for loss caused by ordinary negligence, including moved, changed or lost tasks, missed deadlines, appointments or payments, lost profit, business, time or opportunity, and other indirect loss. You use PowerTasks at your own risk.</p>
<p>Nothing in these terms excludes or limits liability for damage caused intentionally or by gross negligence, for death or personal injury, under product liability law, under data protection law, or any other liability or right that the law does not allow to be excluded or given up. Rights you have as a consumer stay untouched.</p>
<p>If your own conduct contributes to damage, for example by ignoring the warnings on this page, compensation is reduced accordingly, as the law provides.</p>
<h2>Misuse</h2>
<p>Do not use PowerTasks or its server unlawfully, to attack or overload it, or to reach other people's data. If you do, or otherwise break these terms and cause damage, you answer for it under the general rules of law. We may stop or limit the service at any time, with notice where we reasonably can, and block misuse immediately.</p>
<h2>Changes</h2>
<p>We may change these terms or PowerTasks. Changes apply from the day they are published, never to earlier events. The date above shows the latest version. If you do not agree with a change, stop using PowerTasks.</p>
<h2>Law and disputes</h2>
<p>Croatian law applies, without taking away any protection that mandatory law gives you. Which court decides follows the law on jurisdiction. If part of these terms is invalid, the rest still applies.</p>`);

export const PRIVACY_PAGE = page("Privacy policy", "/privacy", `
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
