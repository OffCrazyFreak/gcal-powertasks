// Asked for early, so the words do not jump when the fonts arrive.
export const FONTS = ["figtree", "gabarito"].map((font) => `<link rel="preload" href="/${font}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n");

// The shapes of design/icon.py.
export const LOGO = `<svg viewBox="5 5 118 118" fill="none" stroke-width="18" stroke-linecap="round" aria-hidden="true">
<path stroke="#4285f4" d="M76.94 15.7A50 50 0 0 1 112.3 51.06"/><path stroke="#34a853" d="M112.3 76.94A50 50 0 0 1 76.94 112.3"/>
<path stroke="#fbbc04" d="M51.06 112.3A50 50 0 0 1 15.7 76.94"/><path stroke="#ea4335" d="M15.7 51.06A50 50 0 0 1 51.06 15.7"/>
<path stroke="#4285f4" stroke-width="16" stroke-linejoin="round" d="M40 66 57 83 89 47"/></svg>`;
