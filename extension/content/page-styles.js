import { COLOUR_MENU_CSS } from "../ui/colour-menu.js";

const PAGE_CSS = `
[data-powertasks-past]{display:none!important}
.powertasks-toast{position:fixed;left:16px;bottom:16px;z-index:9999;display:flex;flex-wrap:wrap;align-items:center;gap:8px;
  max-width:420px;padding:12px 16px;border-radius:12px;background:#303134;color:#e8eaed;box-shadow:0 4px 12px #0006;
  font:14px/20px "Google Sans",Roboto,system-ui,sans-serif}
.powertasks-toast p{flex:1 1 100%;margin:0}
.powertasks-toast button{border:0;border-radius:20px;padding:6px 12px;background:none;color:#a8c7fa;font:500 14px/20px "Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
/* Measured against Google's own rows: icon column at 28px, text column at 68px. */
.powertasks-row{margin-top:-12px;padding:0 16px 8px 28px;font:14px/20px "Google Sans",Roboto,system-ui,sans-serif}
.powertasks-row>button{display:grid;grid-template-columns:20px auto;column-gap:20px;align-items:center;min-height:32px;border:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer}
.powertasks-row>button i{width:16px;height:16px;border-radius:50%;justify-self:center}
.powertasks-row .powertasks-menu{margin-left:40px}
`;

export function createStyle(id, css = "") {
  const style = document.createElement("style");

  style.id = id;
  style.textContent = css;
  document.documentElement.append(style);

  return style;
}

export function addPageStyles() {
  createStyle("powertasks-page", PAGE_CSS + COLOUR_MENU_CSS);
}
