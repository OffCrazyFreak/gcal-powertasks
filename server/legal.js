// The public terms and privacy pages. NAME and CONTACT are filled in when the server is bundled.
const UPDATED = "2026-12-23";
const WHO = "CONTROLLER-NAME-TO-BE-SET, Croatia";
const CONTACT = "CONTACT-ADDRESS-TO-BE-SET";

function page(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PowerTasks: ${title}</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem}</style>
</head>
<body>
<p><a href="/">PowerTasks</a> · <a href="/terms">Terms of use</a> · <a href="/privacy">Privacy policy</a></p>
<h1>${title}</h1>
<p>Last updated ${UPDATED}.</p>
${body}
<h2>Contact</h2>
<p>${WHO}. ${CONTACT}</p>
</body>
</html>`;
}

export const HOME_PAGE = page("PowerTasks", `
<p>A free browser extension that colours your tasks in Google Calendar by task list and moves unfinished ones to today.</p>
<p>PowerTasks is an independent hobby project. It is not made, endorsed or supported by Google.</p>`);

export const TERMS_PAGE = page("Terms of use", `
<p><strong>In short.</strong> PowerTasks is free and offered as it is. It can change the day of your tasks. Check your tasks yourself and do not rely on it for anything where a mistake would cost you.</p>
<h2>Accepting these terms</h2>
<p>These terms apply to the extension, the sign-in server, the optional Google script and these pages. By installing or using any of them you accept these terms. If you do not agree, do not use them, and uninstall the extension.</p>
<h2>The service</h2>
<p>PowerTasks is a free, non-commercial project run by one private person. There is no payment, no advertising and no promise of support.</p>
<h2>No warranty</h2>
<p>To the fullest extent the law allows, PowerTasks is provided "as is" and "as available", without any warranty or guarantee of any kind, express or implied, including that it is accurate, secure, uninterrupted, free of errors, fit for a particular purpose, or that it will keep working. It depends on Google Calendar, Google Tasks, Cloudflare and your browser, which can change or stop at any time.</p>
<h2>Your tasks are your responsibility</h2>
<ul>
<li>PowerTasks may move, fail to move or wrongly move tasks, lose or change a task's time, colour a task wrongly or hide it. Undo exists only for a limited time and does not cover everything.</li>
<li>Do not use PowerTasks as your only reminder of deadlines, appointments, medication, payments or anything else that matters.</li>
<li>Check your tasks, keep your own copy of anything important, and switch off any feature you do not want.</li>
<li>You are responsible for your Google account, your device and any Google client of your own that you connect.</li>
</ul>
<h2>Limitation of liability</h2>
<p>To the fullest extent the law allows, the author and anyone who helps with PowerTasks are not liable for any damage or loss of any kind arising from or connected with PowerTasks or your inability to use it. This includes lost, changed or disclosed data, missed deadlines, appointments or payments, lost profit, business, time or opportunity, and indirect or consequential loss, whether the claim is in contract, tort or otherwise, and also if the possibility of such damage was known. You use PowerTasks at your own risk, and your remedy if you are unhappy with it is to stop using it.</p>
<p>Nothing in these terms excludes or limits liability for damage caused intentionally or by gross negligence, for death or personal injury, under product liability law, under data protection law, or any other liability or right that the law does not allow to be excluded or given up. Rights you have as a consumer stay untouched.</p>
<p>If your own conduct contributes to damage, for example by ignoring the warnings on this page, that is taken into account.</p>
<h2>Misuse</h2>
<p>Do not use PowerTasks or its server unlawfully, to attack or overload it, or to reach other people's data. To the extent the law allows, you cover the loss and reasonable costs caused by your own unlawful use or breach of these terms. We may block access or close the service at any time without notice where the law allows.</p>
<h2>Changes</h2>
<p>We may change these terms or PowerTasks. The date above shows the latest version. If you do not agree with a change, stop using PowerTasks.</p>
<h2>Law and disputes</h2>
<p>Croatian law applies. If you use PowerTasks as a consumer, you keep the protection of the mandatory rules of the country where you live, a claim against you is heard by the courts there, and you may sue there or in Zagreb. Otherwise the competent court in Zagreb decides. If part of these terms is invalid, the rest still applies.</p>`);

export const PRIVACY_PAGE = page("Privacy policy", `
<p><strong>In short.</strong> Your tasks stay in your browser and at Google. We keep no copy and no database of users.</p>
<h2>Who is responsible</h2>
<p>The controller is the person named under Contact below.</p>
<h2>What the extension uses</h2>
<p>Your Google Tasks lists and tasks (titles, dates, times, deadlines, whether they are done), the task chips on the Google Calendar page, your PowerTasks settings and your Google sign-in tokens. All of it is kept in your own browser. We cannot see it.</p>
<p>It sends requests only to Google's services, to read your tasks and, when you ask or switch on daily moving, to change the day of unfinished ones.</p>
<h2>The sign-in server</h2>
<p>If you sign in without your own Google client, Google's one-time code or renewal token passes through our server, which adds the app's secret, forwards the request to Google and returns the answer. The server code stores and logs none of it. Cloudflare, which hosts the server and these pages, processes your IP address and request details to deliver and protect them, under its own <a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a>.</p>
<p>The legal basis is providing the service you ask for (Article 6(1)(b) GDPR), and for security and abuse protection our legitimate interest (Article 6(1)(f) GDPR).</p>
<h2>Who else is involved</h2>
<p>Google, which holds your tasks and account under its own privacy policy, and Cloudflare. Both are US companies, so data may be processed outside the European Union, under the EU-US Data Privacy Framework or other safeguards the GDPR allows.</p>
<h2>What we never do</h2>
<p>No ads, no analytics, no cookies, no selling or sharing of your data, and no person reads it. PowerTasks' use of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
<h2>How long, and removing it</h2>
<p>Data in your browser stays until you uninstall the extension or clear its data. Remove PowerTasks' access under <a href="https://myaccount.google.com/permissions">your Google account's connections</a>. We keep nothing to delete, apart from any email you send us, which we keep only as long as needed to answer it.</p>
<h2>Your rights</h2>
<p>Under the GDPR you may ask for access, correction, deletion, restriction or a copy of personal data we hold about you, and object to processing based on legitimate interest. Write to the contact below. You may also complain to the Croatian data protection agency (<a href="https://azop.hr">AZOP</a>) or to the authority where you live.</p>`);
