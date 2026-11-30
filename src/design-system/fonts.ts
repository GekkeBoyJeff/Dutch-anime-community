import { Geist } from 'next/font/google';

// The one typeface of the site, Geist, in the three weights the design uses: 300 for large type, 400 to
// read, 500 for labels and names. The root layout and the Storybook preview both put this variable on
// <html>, and $font-default reads it.
export const defaultFont = Geist({
	subsets: ['latin'],
	weight: ['300', '400', '500'],
	variable: '--font-default',
	display: 'swap',
});
