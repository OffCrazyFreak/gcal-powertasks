// The public page Google's review asks for. Change CONTACT before publishing.
const CONTACT = "CONTACT-ADDRESS-TO-BE-SET";

export const PRIVACY_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PowerTasks privacy policy</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem}</style>
</head>
<body>
<h1>PowerTasks</h1>
<p>A browser extension that colours your tasks in Google Calendar by task list and moves unfinished ones to today. It is not made or endorsed by Google.</p>
<h2>Privacy policy</h2>
<p><strong>What it reads.</strong> Your Google Tasks lists and tasks (titles, dates, times, whether they are done), and the task chips on the Google Calendar page.</p>
<p><strong>Where it is kept.</strong> In your own browser. There is no PowerTasks account and no database of users.</p>
<p><strong>What it changes.</strong> Only the day of unfinished tasks, when you ask it to or switch on daily moving.</p>
<p><strong>What leaves your browser.</strong> Requests to Google's own services. To sign you in, Google's one-time code or renewal token passes through our small server, which adds the app's secret, forwards it to Google and returns the answer. The server stores and logs none of it.</p>
<p><strong>What we never do.</strong> No ads, no analytics, no selling or sharing of data, and no person reads your data. PowerTasks' use of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
<p><strong>Removing your data.</strong> Uninstall the extension, and remove PowerTasks under <a href="https://myaccount.google.com/permissions">your Google account's connections</a>.</p>
<p><strong>Contact.</strong> ${CONTACT}</p>
</body>
</html>`;
