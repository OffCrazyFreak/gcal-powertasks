import { COLOUR_MENU_CSS } from "../ui/colour-menu.js";

const PAGE_CSS = `
[data-powertasks-past]{display:none!important}
@property --powertasks-fade{syntax:"<length>";inherits:false;initial-value:0px}
.powertasks-tip{position:fixed;z-index:10000;max-width:320px;padding:6px 12px;border-radius:6px;pointer-events:none;overflow-wrap:anywhere;
  font:500 12px/16px "Google Sans",Roboto,system-ui,sans-serif;animation:powertasks-tip .15s ease-out}
.powertasks-tip.light{background:#fafafa;color:#18181b;--tip:#fafafa}
.powertasks-tip.dark{background:#18181b;color:#fafafa;--tip:#18181b}
.powertasks-tip::after{content:"";position:absolute;left:var(--arrow);top:100%;width:8px;height:8px;background:var(--tip);transform:translate(-50%,-50%) rotate(45deg);border-radius:2px}
.powertasks-tip.below::after{top:0}
@keyframes powertasks-tip{from{opacity:0;transform:scale(.95)}}
[data-powertasks-moved]{transition:top .2s ease,left .2s ease,width .2s ease}
[data-powertasks-cut]{text-overflow:clip!important}
[data-eventchip][style*="height"] [data-powertasks-cut]{mask-image:linear-gradient(90deg,transparent,#000 var(--powertasks-fade,0px),#000 calc(100% - 14px),transparent)}
@media(prefers-reduced-motion:reduce){.powertasks-tip{animation:none}[data-powertasks-moved]{transition:none}}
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
.powertasks-fields{margin:8px 0 4px 40px;display:grid;gap:6px}
.powertasks-fields p{margin:0;font-weight:500}
.powertasks-fields p[role="alert"]{font-weight:400;color:#d1242f}
.powertasks-levels{display:flex;flex-wrap:wrap;gap:4px}
.powertasks-levels button{display:flex;align-items:center;gap:4px;border:1px solid #8886;border-radius:16px;padding:2px 8px;background:none;color:inherit;font:12px/18px "Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
.powertasks-levels button[aria-pressed="true"]{background:#c2e7ff;border-color:#c2e7ff;color:#001d35}
.powertasks-levels img{width:16px;height:13px}
.powertasks-fields label{display:flex;align-items:center;gap:8px}
.powertasks-fields input{font:inherit;color:inherit;background:none;border:1px solid #8886;border-radius:8px;padding:2px 8px}
#powertasks-move{margin:0 12px;border:0;border-radius:20px;padding:6px 14px;background:#fce8e6;color:#8c1d18;font:500 14px/20px "Google Sans",Roboto,system-ui,sans-serif;white-space:nowrap;cursor:pointer}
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
