import { element } from "./dom.js";

const SITE = "https://powertasks.app";

// Shown beside the first Connect button, so the terms can be read before agreeing; afterwards just the links.
export function termsLine(isAccepted = false) {
  const link = (path, text) => element("a", { href: `${SITE}${path}`, target: "_blank", rel: "noreferrer", text });

  if (isAccepted) return element("p", { class: "terms" }, link("/terms-of-use", "Terms of use"), " · ", link("/privacy-policy", "Privacy policy"));

  return element("p", { class: "terms" }, "By continuing you accept the ", link("/terms-of-use", "Terms of use"), " and ",
    link("/privacy-policy", "Privacy policy"), ".");
}
