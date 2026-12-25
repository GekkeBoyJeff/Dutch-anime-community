// The two widths where the layout changes, defined once because Sass (through styles.config.mjs) and the components
// both need them. Below `tablet` is the phone. The design is drawn at 390 (phone), 834 (tablet) and 1440 (desktop); a
// laptop between 1024 and 1279 still gets the tablet layout.
export const breakpoints = {
	tablet: '48rem',
	desktop: '80rem',
};

// The same lines as media queries, for the screens that choose in code (useMediaQuery): below the tablet width (a phone,
// like bp(tablet, true)) and below the desktop width (like bp(desktop, true)). "not all and (min-width: …)" matches
// exactly where "(min-width: …)" does not. Both are false in the static export, which has no screen, so a built page
// is laid out as a desktop.
export const PHONE_QUERY = `not all and (min-width: ${breakpoints.tablet})`;
export const BELOW_DESKTOP_QUERY = `not all and (min-width: ${breakpoints.desktop})`;
