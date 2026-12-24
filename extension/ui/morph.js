// Brings the page's nodes in line with freshly built ones, keeping the old nodes so changes can animate.
const HANDLERS = ["onclick", "onchange", "oninput", "ontoggle"];

function isSame(now, next) {
  return now.nodeName === next.nodeName && now.getAttribute?.("data-focus") === next.getAttribute?.("data-focus");
}

function sync(now, next) {
  const isNewValue = now.getAttribute("value") !== next.getAttribute("value");

  for (const { name } of [...now.attributes]) if (!next.hasAttribute(name)) now.removeAttribute(name);
  for (const { name, value } of next.attributes) if (now.getAttribute(name) !== value) now.setAttribute(name, value);
  for (const name of HANDLERS) if (name in now) now[name] = next[name];
  // What was typed or picked lives in the property; a field being typed in is left alone.
  if (now.nodeName === "INPUT" && now.type !== "file" && (isNewValue || now !== document.activeElement)) now.value = next.value;
}

export function morph(container, built) {
  const next = [...built.childNodes];

  for (const [index, wanted] of next.entries()) {
    const now = container.childNodes[index];

    if (!now) container.append(wanted);
    else if (!isSame(now, wanted)) now.replaceWith(wanted);
    else if (now.nodeType === Node.ELEMENT_NODE) {
      const value = wanted.nodeName === "SELECT" ? wanted.value : null;

      sync(now, wanted);
      morph(now, wanted);
      if (value !== null) now.value = value;
    } else if (now.textContent !== wanted.textContent) now.textContent = wanted.textContent;
  }
  while (container.childNodes.length > next.length) container.lastChild.remove();
}
