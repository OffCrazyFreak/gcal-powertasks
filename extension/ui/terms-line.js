import { element } from "./dom.js";

const SITE = "https://powertasks.pages.dev";

// Shown beside every Connect button, so the terms can be read before agreeing to them.
export function termsLine() {
  const link = (path, text) => element("a", { href: `${SITE}${path}`, target: "_blank", rel: "noreferrer", text });

  return element("p", { class: "terms" }, "By continuing you accept the ", link("/terms", "Terms of use"), " and ",
    link("/privacy", "Privacy policy"), ".");
}
