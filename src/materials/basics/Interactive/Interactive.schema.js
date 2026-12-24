import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const interactiveSchema = {
	title: 'Interactive',
	type: 'object',
	additionalProperties: false,
	takesHtmlAttributes: 'HTMLAttributes',
	properties: {
		url: {
			description: 'Where it goes. Without a url it is a `<button>`; a path on this site becomes a Next.js `<Link>`; an http(s) address or target="_blank" becomes a normal `<a>` that leaves the site.',
			type: 'string',
		},
		target: {
			description: 'The `<a>` target, e.g. "_blank" to open a new tab.',
			type: 'string',
		},
		download: {
			description: 'Asks the browser to download the file instead of opening it (links only). Defaults to false.',
			type: 'boolean',
		},
		isSponsored: {
			description: 'A link someone paid for, such as a partner\'s in a paid partnership: search engines are told so (rel="sponsored"). Links that leave the site only. Defaults to false.',
			type: 'boolean',
		},
		isScrollKept: {
			description: 'Keeps the scroll position when a link opens a page on this site, instead of jumping to the top. Defaults to false.',
			type: 'boolean',
		},
		type: {
			description: 'The `<button>` type when there is no url. Defaults to \'button\', so it never submits a form by accident.',
			enum: ['button', 'submit', 'reset'],
		},
		disabled: {
			description: 'Blocks the click and the navigation. Defaults to false.',
			type: 'boolean',
		},
		isPending: {
			description: 'Blocks the click like `disabled` while what an earlier click started still runs (a save), but keeps the keyboard focus. Defaults to false.',
			type: 'boolean',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon. Interactive itself then shows only the icon, and `value` becomes the name a screen reader reads out; Button, Link and Pill show it beside their text.',
		},
		value: {
			description: 'The visible text; with an icon on Interactive itself, only a screen reader reads it.',
			type: 'string',
		},
		ariaLabel: {
			description: 'The accessible name, needed when an icon replaces the text.',
			type: 'string',
		},
		ariaExpanded: {
			description: 'For a trigger that opens a menu or panel: whether it is open now.',
			type: 'boolean',
		},
		ariaCurrent: {
			description: 'Marks the current one: the link to the page you are on (\'page\'), or the open item of a list (\'true\').',
			enum: ['page', 'step', 'location', 'date', 'time', 'true'],
		},
		ariaPressed: {
			description: 'For a toggle button: whether it is switched on. Not allowed on a link.',
			type: 'boolean',
		},
		onClick: {
			description: 'What happens on a click. It is not called while `disabled` or `isPending` is on.',
			kind: 'function',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
		children: {
			description: 'What it shows when it has no value and no icon, such as a row that a part draws inside it.',
			kind: 'node',
		},
		ref: {
			description: 'The element, for Base UI, which renders a trigger as this component and finds it on the page by it.',
			kind: 'ref',
		},
	},
};
