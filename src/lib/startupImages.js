// What: the startup images of the installed app on an iPhone: for which screens there is one, what each file is called,
// and the links an iPhone finds them by.
// Why: an iPhone shows a startup image only when its size is exactly that of the screen, so every size needs its own. The
// build draws them (src/app/startup-images) and the root layout links them; Android draws its own from the manifest.
// Use: metadata.appleWebApp.startupImage = STARTUP_IMAGES; IPHONE_SCREENS.map(buildStartupImageName)

export type IphoneScreen = {
	// The size in CSS pixels, held upright.
	width: number;
	height: number;
	// How many real pixels one of those is.
	density: number;
};

// Every size of iPhone that runs iOS 17 or later. A new size of iPhone is a new line here; without one it opens on an
// empty screen, and the splash screen comes over that. No two may share both width and density: those choose the image.
export const IPHONE_SCREENS: IphoneScreen[] = [
	{
		width: 375,
		height: 667,
		density: 2,
	},
	{
		width: 414,
		height: 896,
		density: 2,
	},
	{
		width: 375,
		height: 812,
		density: 3,
	},
	{
		width: 414,
		height: 896,
		density: 3,
	},
	{
		width: 390,
		height: 844,
		density: 3,
	},
	{
		width: 428,
		height: 926,
		density: 3,
	},
	{
		width: 393,
		height: 852,
		density: 3,
	},
	{
		width: 430,
		height: 932,
		density: 3,
	},
	{
		width: 402,
		height: 874,
		density: 3,
	},
	{
		width: 440,
		height: 956,
		density: 3,
	},
	{
		width: 420,
		height: 912,
		density: 3,
	},
];

// The file of one screen: "390x844-3x.png".
export const buildStartupImageName = ({ width, height, density }: IphoneScreen): string => `${width}x${height}-${density}x.png`;

// The links, as Next.js writes them into the head of every page. They leave the height out: iOS 27 reads it wrong there and
// would use no image at all (https://bugs.webkit.org/show_bug.cgi?id=326500).
export const STARTUP_IMAGES = IPHONE_SCREENS.map((screen) => ({
	url: `/startup-images/${buildStartupImageName(screen)}`,
	media: `(device-width: ${screen.width}px) and (-webkit-device-pixel-ratio: ${screen.density}) and (orientation: portrait)`,
}));
