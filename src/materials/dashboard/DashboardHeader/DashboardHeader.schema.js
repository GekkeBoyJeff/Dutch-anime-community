import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { breadcrumbSchema } from '@/materials/basics/Breadcrumb/Breadcrumb.schema';
import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { interactiveSchema } from '@/materials/basics/Interactive/Interactive.schema';
import { letterMarkSchema } from '@/materials/basics/LetterMark/LetterMark.schema';
import { mediaSchema } from '@/materials/basics/Media/Media.schema';
import { metaSchema } from '@/materials/basics/Meta/Meta.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';
import { searchFieldSchema } from '@/materials/dashboard/SearchField/SearchField.schema';

const moduleKeySchema = {
	enum: ['apps', 'cons', 'content', 'events', 'manage', 'me', 'members', 'messages', 'money', 'start'],
};

const accessSchema = {
	enum: ['edit', 'read', 'none'],
};

const modulePageSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['label', 'icon', 'url'],
	properties: {
		label: {
			description: 'The name in the menu, the breadcrumb and the tabs ("Declaraties").',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'The icon of the page, beside its name in the search (⌘K).',
		},
		url: {
			description: 'Where the page is ("/dashboard/geld/declaraties/"). A detail under it (one declaration) has a longer url that starts with this one, so the page stays marked while you look at the detail.',
			type: 'string',
		},
		count: {
			description: 'How many things wait on the page, beside its name. Leave it out when nothing waits.',
			type: 'number',
		},
		isMenuOnly: {
			description: 'The page is in the menu but not one of the tabs under the title on a tablet and a phone, such as a page without a screen yet. Defaults to false.',
			type: 'boolean',
		},
		otherUrls: {
			description: 'Addresses outside this page\'s own url whose screens belong under it, as details of this page (the plan form belongs under "Concepten"). Defaults to none.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
	},
};

const dashboardModuleSchema = {
	description: 'One module of the dashboard (Start, Evenementen, Cons, Apps, Leden, Geld, Inhoud, Berichten, Beheer, and Jij).',
	type: 'object',
	additionalProperties: false,
	required: ['key', 'label', 'icon', 'url', 'access', 'pages'],
	properties: {
		key: {
			...moduleKeySchema,
			description: 'The module as the database names it (\'money\' for Geld), to find it by.',
		},
		label: {
			description: 'The name in the menu ("Geld").',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'The icon before the name.',
		},
		url: {
			description: 'Where the module opens: the url of its first page, or of the module itself when it has no pages (Start).',
			type: 'string',
		},
		access: {
			...accessSchema,
			description: 'What the signed-in member may do in it: change things (edit), only look (read), or nothing (none). It comes from their rank and internal roles; the database enforces it, the menu only follows it. A module with \'none\' is left out of the menu.',
		},
		pages: {
			description: 'Its pages, in menu order. Start, Cons and Apps have none: an empty list.',
			type: 'array',
			items: modulePageSchema,
		},
		hasNews: {
			description: 'Whether something new waits in it for the viewer, shown as a red dot on its row and its tab: for a member, a notification about one of their events that they have not opened yet (src/modules/dashboard/data/menuCounts.ts). Defaults to false.',
			type: 'boolean',
		},
		buttonIconPosition: {
			description: 'Where the icon stands on the buttons of its pages: after the words (\'end\') or before them (\'start\'). Defaults to the dashboard\'s own side (DASHBOARD_BUTTONS).',
			enum: ['end', 'start'],
		},
	},
};

export const dashboardHeaderSchema = {
	title: 'DashboardHeader',
	type: 'object',
	additionalProperties: false,
	required: ['modules', 'ownModule', 'currentPath'],
	properties: {
		modules: {
			description: 'The same modules the menu gets, so the header and the menu always agree on where you are.',
			type: 'array',
			items: dashboardModuleSchema,
		},
		ownModule: {
			...dashboardModuleSchema,
			description: 'The same "Jij" module the menu gets.',
		},
		currentPath: {
			description: 'The path of the page on screen, with its query ("/dashboard/evenementen/evenement/?id=dcc-winter").',
			type: 'string',
		},
		title: {
			description: 'The title, for a detail ("Dutch Comic Con winter") or a page with a title of its own ("Start"). Defaults to the page you are on.',
			type: 'string',
		},
		crumb: {
			description: 'The detail\'s name in the breadcrumb, when the title is not its name, such as the amount of a declaration. Defaults to the title.',
			type: 'string',
		},
		parent: {
			...breadcrumbSchema.properties.items.items,
			description: 'For a detail inside a detail, such as all answers to one question of a survey: the detail it belongs to, as a step in the breadcrumb that the way back leads to. Leave it out for a plain detail.',
		},
		facts: {
			description: 'The facts under the title, such as the date and the place of an event; never a paragraph.',
			type: 'array',
			items: metaSchema.properties.items.items,
		},
		tag: {
			...tagSchema,
			description: 'A tag beside the title, such as the kind of event ("Con"). It is always drawn as a pill.',
		},
		media: {
			...mediaSchema,
			description: 'A photo before the title, such as the event\'s. Leave it out for a page.',
		},
		avatar: {
			...avatarSchema,
			description: 'The face of who the page is about: of a member (a member\'s dossier, Jij) their photo, or Amelia without one; of someone without an account, such as a contact at a con, the letters of their name, on a phone above the title. Leave it out for any other page.',
		},
		letterMark: {
			...letterMarkSchema,
			description: 'For a con: its logo, or its short name (\'DCC\') in a square of its colour, before the title and on a phone above it; the header sets its size. Leave it out for any other page.',
		},
		step: {
			description: 'For a page in steps, such as the seven of a new edition: which step is on screen, under the title with a bar that fills per step. Only below the desktop width, where the page has no room for its list of steps; on a phone it takes the place of the facts. Defaults to none.',
			type: 'object',
			additionalProperties: false,
			required: ['number', 'count', 'label'],
			properties: {
				number: {
					description: 'Its number, counted from 1.',
					type: 'number',
				},
				count: {
					description: 'How many steps there are.',
					type: 'number',
				},
				label: {
					description: 'Its name ("Naam en foto").',
					type: 'string',
				},
				note: {
					description: 'A word after the name ("niet verplicht").',
					type: 'string',
				},
			},
		},
		actions: {
			description: 'The buttons on the right, the main one last, or before one that stands beside it. They only show with edit access to the module (or on a page that is the viewer\'s own, see isOwn); with read access the header says "Alleen lezen" instead. Below the desktop width each goes where its mobilePlace says, by default in the row at the top of the tab bar.',
			type: 'array',
			items: {
				description: 'One button of the header: everything a Button takes, plus where it goes below the desktop width. The main one in the tab bar, the last that does not stand beside it, is wide unless its isWide is false: then on a phone it floats at the right above the tab bar, at its own width, without the card behind it, and on a tablet it stands beside the title, as with mobilePlace \'inline\'.',
				type: 'object',
				additionalProperties: false,
				properties: {
					url: interactiveSchema.properties.url,
					target: interactiveSchema.properties.target,
					download: interactiveSchema.properties.download,
					isSponsored: interactiveSchema.properties.isSponsored,
					isScrollKept: interactiveSchema.properties.isScrollKept,
					type: interactiveSchema.properties.type,
					disabled: interactiveSchema.properties.disabled,
					isPending: interactiveSchema.properties.isPending,
					icon: interactiveSchema.properties.icon,
					value: interactiveSchema.properties.value,
					ariaLabel: interactiveSchema.properties.ariaLabel,
					ariaExpanded: interactiveSchema.properties.ariaExpanded,
					ariaCurrent: interactiveSchema.properties.ariaCurrent,
					ariaPressed: interactiveSchema.properties.ariaPressed,
					onClick: interactiveSchema.properties.onClick,
					className: interactiveSchema.properties.className,
					variant: buttonSchema.properties.variant,
					size: buttonSchema.properties.size,
					iconPosition: buttonSchema.properties.iconPosition,
					isWide: buttonSchema.properties.isWide,
					mobilePlace: {
						description: 'Where the button goes below the desktop width, where the tab bar is (on a phone and a tablet): in the row at the top of the tab bar\'s card (\'bottom\'), where only the main one has its words; in that row with its words too, beside the main one (\'beside\'), for a second way on that is used as much, such as "Mailen" beside "Bellen"; in the header, under the title on a phone and beside it on a tablet (\'inline\'); on a phone only, beside the title at the right (\'title\'), for a control the page shows in its own place from the tablet up, such as the Filter of a list; or nowhere (\'none\'), for a button a phone does without, such as "Annuleren" beside "Opslaan", whose changes the page\'s way back leaves behind. With \'none\' it shows only from the desktop width up. Defaults to \'bottom\'.',
						enum: ['bottom', 'beside', 'inline', 'title', 'none'],
					},
					isMobileOnly: {
						description: 'Shows the button only below the desktop width, for one a computer does not need, such as "Instellingen" for a post, which a computer shows beside the editor. Defaults to false.',
						type: 'boolean',
					},
				},
			},
		},
		tabs: {
			description: 'The parts of a detail, as tabs under the title ("Overzicht", "Programma", "Rooster" …).',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['label', 'url'],
				properties: {
					label: {
						description: 'The name of the part.',
						type: 'string',
					},
					url: {
						description: 'Where the part is. The tab whose url is the current path is marked; without one, the first.',
						type: 'string',
					},
					count: {
						description: 'How many things wait in the part, or how many it holds, beside its name ("Rooster 1", "Documenten 14"). Defaults to none.',
						type: 'number',
					},
				},
			},
		},
		search: {
			...searchFieldSchema,
			description: 'A search over the page (SearchField), such as the forms of "Berichten › Formulieren": on a desktop at the right of the title, before the actions; below it under the title and the tabs, at full width. Only the default header has one.',
		},
		isOwn: {
			description: 'A page that is the viewer\'s own inside a module they only read, such as their own blocks at a con or signing up for an event: it shows no "Alleen lezen" and does show the actions, because there they do change things.',
			type: 'boolean',
		},
		variant: {
			description: 'How the header looks. Each stands on the page colour above the white panel (DashboardPage places it there): default: the breadcrumb (on a detail with the way back before it), the title with its facts, the actions at its right and the tabs at its foot. hero: for a page that opens with the member\'s name or a greeting: the title, its facts as one line joined by a dot (without their icons), and the actions under them, in the header at every width. It has no breadcrumb, tag, photo, face or tabs. breadcrumb: only the way back and the breadcrumb, for a page whose content names it itself (a dark block with the page\'s word in it): the title is only read out, as the page\'s heading. It has no facts, tag, photo, face, actions or tabs.',
			enum: ['default', 'hero', 'breadcrumb'],
		},
		isDesktopOnly: {
			description: 'Shows the header only from the desktop width up, for a page that below it is one part on a screen of its own, with its own way back, such as an open conversation in "Berichten"; below it the actions then stay out of the tab bar too.',
			type: 'boolean',
		},
	},
};
