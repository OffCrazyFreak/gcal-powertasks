const PATH = "M12 5C5 5 2 12 2 12s3 7 10 7 10-7 10-7-3-7-10-7zm0 11a4 4 0 110-8 4 4 0 010 8z";

export function eyeIcon(isShown) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const eye = document.createElementNS(svg.namespaceURI, "path");

  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  eye.setAttribute("d", PATH);
  svg.append(eye);

  if (!isShown) {
    const slash = document.createElementNS(svg.namespaceURI, "path");

    slash.setAttribute("d", "M4 3l17 17");
    slash.setAttribute("stroke", "currentColor");
    slash.setAttribute("stroke-width", "2.5");
    svg.append(slash);
  }

  return svg;
}
