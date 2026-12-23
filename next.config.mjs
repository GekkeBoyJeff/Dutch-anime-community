import { IMAGE_WIDTHS } from './src/lib/imageWidths.mjs';
import { SCSS_LOAD_PATHS, SCSS_PRELUDE } from './styles.config.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
	// The site is a static export: `next build` writes plain HTML, CSS and JS into out/, which any web
	// host can serve. Pages that need data fetch it in the browser from Supabase.
	experimental: {
		// The route tests (playwright.config.ts) turn this off: kept between two runs, it can make the dev server load its
		// pages again without end.
		turbopackFileSystemCacheForDev: process.env.IS_ROUTE_TEST !== 'true',
	},
	output: 'export',

	// Writes /login/index.html instead of /login.html, so an ordinary web server (Apache on DirectAdmin)
	// finds every page without rewrite rules.
	trailingSlash: true,

	// When this build was made, put into the code as process.env.BUILD_TIME. The dashboard's copy of its cache on the
	// device carries it (src/data/dashboardCache.ts), so a copy an earlier build wrote, whose data may have another
	// shape, is thrown away. Next.js gives the browser no build id of its own; its deploymentId would also change every
	// asset address, and with it what the service worker keeps offline.
	env: {
		BUILD_TIME: String(Date.now()),
	},

	// next/image without the image server of Next.js, which a static export does not have: every photo is kept in the
	// widths of IMAGE_WIDTHS, and getImageUrl.ts gives the file of each. next/image only asks for these widths. The ones
	// under 384 are for small pictures (avatars, icons), which Next.js takes as `imageSizes`; the rest are `deviceSizes`.
	images: {
		loader: 'custom',
		loaderFile: './src/lib/getImageUrl.ts',
		imageSizes: IMAGE_WIDTHS.filter((width) => width < 384),
		deviceSizes: IMAGE_WIDTHS.filter((width) => width >= 384),
	},

	// Every .scss file gets the design-system tokens and mixins prepended (see styles.config.mjs), so no
	// component stylesheet needs its own `@use`.
	sassOptions: {
		implementation: 'sass-embedded',
		loadPaths: SCSS_LOAD_PATHS,
		additionalData: SCSS_PRELUDE,
	},
};

// The service worker is not made here: `serwist build` makes it after `next build` (serwist.config.mjs).

export default nextConfig;
