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
.powertasks-row{padding:4px 16px 4px 28px;box-sizing:border-box;width:100%;min-width:0;font:14px/20px "Google Sans",Roboto,system-ui,sans-serif}
.powertasks-row>button,.powertasks-fields label{display:grid;grid-template-columns:20px 1fr auto;column-gap:20px;align-items:center;width:100%;min-height:44px;text-align:start}
.powertasks-row>button{border:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer}
.powertasks-row>button::after{content:"⌄";padding:0 12px;transition:transform .18s}
.powertasks-row>button[aria-expanded=true]::after{transform:rotate(180deg)}
.powertasks-row>button i{width:16px;height:16px;border-radius:50%;justify-self:center}
.powertasks-fields label>:first-child{text-align:center;font-size:20px}
.powertasks-fields p{margin:0;color:#d1242f}
.powertasks-fields select,.powertasks-fields input{font:inherit;color:inherit;background:transparent;border:1px solid #8888;border-radius:18px;height:36px;padding:0 12px;min-width:0}
.powertasks-fields select{cursor:pointer}
.powertasks-fields option{color:CanvasText;background:Canvas}
.powertasks-row .powertasks-menu{max-height:30vh;overflow:auto}
@media(max-width:420px){.powertasks-fields label{column-gap:10px}}
@media(prefers-reduced-motion:reduce){.powertasks-row>button::after{transition:none}}
.powertasks-row .powertasks-menu{width:100%;box-sizing:border-box;grid-template-columns:repeat(8,minmax(0,1fr));justify-items:center;gap:8px 4px;padding:8px 4px}
.powertasks-row .powertasks-menu .swatch{max-width:100%;aspect-ratio:1;height:auto}
.powertasks-row .powertasks-menu label{justify-self:start}
@media(prefers-reduced-motion:no-preference){
  .powertasks-row .powertasks-menu{animation:powertasks-open .18s ease-out}
  @keyframes powertasks-open{from{opacity:0;transform:translateY(-6px)}}
}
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
