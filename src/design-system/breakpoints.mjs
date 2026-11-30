// The two widths where the layout changes, defined once because Sass (through styles.config.mjs) and
// TypeScript both need them. Below `tablet` is the phone. The design is drawn at 390 (phone), 834 (tablet)
// and 1440 (desktop); a laptop between 1024 and 1279 still gets the tablet layout.
export const breakpoints = {
	tablet: '48rem',
	desktop: '80rem',
};
