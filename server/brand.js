// Asked for early, so the words do not jump when the fonts arrive.
export const FONTS = ["figtree", "gabarito"].map((font) => `<link rel="preload" href="/${font}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n");

// The icon and README generators also read this SVG.
export const LOGO = `<svg aria-hidden="true" viewBox="3 3 94 94">
<path fill="#b59aff" d="M13 67Q11 60 17 64L30 73Q36 77 42 73L73 51Q81 45 78 54L74 64Q73 67 69 69L42 90Q36 94 30 90L19 82Q16 80 15 75Z"/>
<path fill="#8457f5" d="M5 31Q3 22 11 27L37 43L87 11Q98 4 93 16L86 31Q84 35 80 38L42 65Q36 69 30 65L14 54Q10 51 9 46Z"/>
</svg>`;
