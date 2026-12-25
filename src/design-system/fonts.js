import { Geist } from 'next/font/google';

// The one typeface of the site, Geist, a variable font: one file holds every weight, of which the design uses four
// (300 for large type, 400 to read, 500 for labels and names, 600 for the heavy headline). next/font types Geist's
// weight as one weight, a list of them or 'variable', without a range, so it loads the variable file. The root layout
// and the Storybook preview both put this variable on <html>, and $font-default reads it. The share cards draw in Geist
// Bold from Geist-Bold.ttf beside this file, because next/og reads no WOFF2.
export const defaultFont = Geist({
	subsets: ['latin'],
	weight: 'variable',
	variable: '--font-default',
	display: 'swap',
});
