// What: the messages a story and the panel "Beeldmaten" send each other over Storybook's channel, what a measurement
// holds, and the pixel densities the panel judges.
// Why: the panel lives in Storybook's own window and the story in its frame, built as two separate bundles; they only
// meet over the channel, so both import what they say to each other from here.
// Use: emit(IMAGE_SIZES_REQUEST, 1279) in the panel; the story answers with IMAGE_SIZES_RESULT at that width.

// The panel asks the story to measure, at a screen width or at the one it has; the story answers once it has that
// width. "Toon" asks the story to point at one picture.
export const IMAGE_SIZES_REQUEST = 'dac/image-sizes/request';
export const IMAGE_SIZES_RESULT = 'dac/image-sizes/result';
export const IMAGE_SIZES_SHOW = 'dac/image-sizes/show';

// The device pixels per CSS pixel the panel judges: a plain screen, most laptops and tablets, and most phones.
export const DENSITIES = [1, 2, 3];

// One picture as measured, in CSS pixels: its place in the story (to point at it), the part it sits in, its file, the
// width its `sizes` asks at this screen width and the width it is drawn, and per density the file the browser takes
// for each. A picture that could have widths but has no `size` loads its whole file (`isWithoutSize`); one that has no
// widths at all (an SVG, a picture from elsewhere) has neither `asked` nor `files`.
export type MeasuredPicture = {
	index: number;
	part: string;
	file: string;
	asked?: number;
	drawn: number;
	isWithoutSize?: boolean;
	files?: {
		asked: number[];
		needed: number[];
	};
};

// What the story sends back: the screen width it measured at and every picture in it.
export type ImageSizesMeasurement = {
	width: number;
	pictures: MeasuredPicture[];
};
