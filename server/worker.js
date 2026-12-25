// PowerTasks' sign-in server: adds the app's Google secret to a token request and passes the answer back.
// It stores nothing and logs nothing.
import { HOME_PAGE } from "./home.js";
import { SITE, PRIVACY_PAGE, TERMS_PAGE, UNINSTALLED_PAGE } from "./legal.js";

const PAGES = { "/": HOME_PAGE, "/privacy-policy": PRIVACY_PAGE, "/terms-of-use": TERMS_PAGE, "/uninstalled": UNINSTALLED_PAGE };

// Filled in by bundle.py with the icon, share picture, browser logos and fonts, as the server is one file.
const ASSETS = {};
const TYPES = { png: "image/png", ico: "image/png", woff2: "font/woff2", svg: "image/svg+xml" };
const LEGACY = { "/privacy": "/privacy-policy", "/terms": "/terms-of-use" };
const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(PAGES).filter((path) => path !== "/uninstalled").map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join("\n")}
</urlset>`;

const GOOGLE = "https://oauth2.googleapis.com/token";
const FIELDS = {
  authorization_code: ["code", "code_verifier", "redirect_uri"],
  refresh_token: ["refresh_token"],
};

// The extension asks from its own origin and holds no permission for this server, so any origin may read.
// That gives a website nothing: it would still need a sign-in code and its verifier, or a renewal token.
const OPEN = { "Access-Control-Allow-Origin": "*" };

function refuse(status, error) {
  return Response.json({ error: "invalid_request", error_description: error }, { status, headers: OPEN });
}

// Only the fields a grant needs go on to Google, and only for this extension's addresses.
function checkedFields(form, allowed) {
  const grant = form.get("grant_type");
  const names = Object.hasOwn(FIELDS, grant) ? FIELDS[grant] : null;

  if (!names || !names.every((name) => form.get(name))) return null;
  if (grant === "authorization_code" && !allowed.includes(form.get("redirect_uri"))) return null;

  return Object.fromEntries([["grant_type", grant], ...names.map((name) => [name, form.get(name)])]);
}

function allowedRedirects(env) {
  return (env.ALLOWED_REDIRECTS ?? "").split(",").map((entry) => entry.trim());
}

async function exchange(request, env) {
  const form = new URLSearchParams(await request.text());
  const fields = checkedFields(form, allowedRedirects(env));

  if (!fields) return refuse(400, "That is not a PowerTasks sign-in request.");

  const body = new URLSearchParams({ ...fields, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET });
  const answer = await fetch(GOOGLE, { method: "POST", body });

  return new Response(answer.body, {
    status: answer.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...OPEN },
  });
}

// Google only verifies addresses on a domain we own, so Chrome's and Edge's sign-in answer comes here
// and is handed on. The state starts with the extension's id, and only listed extensions get it.
function handOn(url, allowed) {
  const [id] = (url.searchParams.get("state") ?? "").split(".");
  const target = `https://${id}.chromiumapp.org/`;

  if (!allowed.includes(target)) return refuse(400, "That is not a PowerTasks sign-in answer.");

  return new Response(null, {
    status: 302,
    headers: { Location: `${target}${url.search}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/oauth/callback") return handOn(url, allowedRedirects(env));
    if (pathname === "/token") return request.method === "POST" ? exchange(request, env) : refuse(405, "Use POST.");
    if (Object.hasOwn(LEGACY, pathname)) return Response.redirect(`${SITE}${LEGACY[pathname]}${url.search}`, 301);
    if (pathname === "/sitemap.xml") return new Response(SITEMAP, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
    if (pathname === "/robots.txt") return new Response(`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
    if (Object.hasOwn(PAGES, pathname)) {
      // Only the pages move: older extensions still sign in through the pages.dev address.
      if (url.hostname === "powertasks.pages.dev") return Response.redirect(`${SITE}${pathname}${url.search}`, 301);

      return new Response(PAGES[pathname], { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    if (Object.hasOwn(ASSETS, pathname)) {
      const text = atob(ASSETS[pathname]);
      const bytes = new Uint8Array(text.length);

      // A plain loop, as the pictures are large for the time a free worker gets.
      for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index);

      return new Response(bytes, { headers: { "Content-Type": TYPES[pathname.split(".").pop()], "Cache-Control": "public, max-age=86400" } });
    }

    return new Response("Not found", { status: 404 });
  },
};
