// Builds elements without innerHTML. "on..." keys become listeners, "text" the text content.
export function element(tag, props = {}, ...children) {
  const node = document.createElement(tag);

  for (const [name, value] of Object.entries(props)) {
    if (name === "text") node.textContent = value;
    // A property, so a redraw can hand the newest handler to a node it keeps.
    else if (name.startsWith("on")) node[name] = value;
    else if (value !== false && value !== undefined) node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.filter(Boolean));

  return node;
}
