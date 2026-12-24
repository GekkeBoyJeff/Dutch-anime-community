import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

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
	type: 'object',
	additionalProperties: false,
	required: ['key', 'label', 'icon', 'url', 'access', 'pages'],
	properties: {
		key: {
			...moduleKeySchema,
			description: 'The module as the database names it (\'money\'), to find it by.\n\nA module as the database names it (\'money\' for Geld).',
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
			description: 'What the signed-in member may do in it (see Access). A module with \'none\' is left out of the menu.\n\nWhat the signed-in member may do in a module: change things (edit), only look (read), or nothing (none). It comes from their rank and internal roles; the database enforces it, the menu only follows it.',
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

export const dashboardMenuSchema = {
	title: 'DashboardMenu',
	type: 'object',
	additionalProperties: false,
	required: [
		'modules',
		'ownModule',
		'member',
		'currentPath',
		'help',
		'hasNotificationList',
		'onSignOut',
		'onOpenSearch',
		'onOpenNotifications',
		'onOpenCard',
	],
	properties: {
		modules: {
			description: 'The modules, in menu order. The ones without access are left out; below the desktop width the first three get a tab, and every one is in the menu that the middle tab opens.',
			type: 'array',
			items: dashboardModuleSchema,
		},
		ownModule: {
			...dashboardModuleSchema,
			description: '"Jij", the member\'s own module: their card, declarations, notifications and details. It opens from their name.\n\nOne module of the dashboard (Start, Evenementen, Cons, Apps, Leden, Geld, Inhoud, Berichten, Beheer, and Jij).',
		},
		member: {
			description: 'Who is signed in.\n\nWho is signed in, shown at the foot of the menu.',
			type: 'object',
			additionalProperties: false,
			required: ['name', 'role'],
			properties: {
				name: {
					description: 'Their name ("Name Surname").',
					type: 'string',
				},
				role: {
					description: 'Their rank and internal roles, under the name ("Yakuza · penningmeester").',
					type: 'string',
				},
				avatarUrl: {
					description: 'Their Discord photo. Without it Amelia shows.',
					type: 'string',
				},
			},
		},
		currentPath: {
			description: 'The path of the page on screen, with or without its query ("/dashboard/geld/declaraties/").',
			type: 'string',
		},
		help: {
			description: 'The links under "Help" at the foot of the menu ("Handboek"). With none, there is no "Help".',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['label', 'url', 'icon'],
				properties: {
					label: {
						description: 'The visible text ("Handboek").',
						type: 'string',
					},
					url: {
						description: 'Where it goes.',
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'The icon before the text.',
					},
				},
			},
		},
		hasNotificationList: {
			description: 'Whether whoever is signed in has the list of their notifications, behind the bell. A member has none (ViewerMap.hasNotificationList), and gets the button to their own card in its place.',
			type: 'boolean',
		},
		onSignOut: {
			description: 'Signs the member out, from "Uitloggen" under the pages of "Jij" (below the desktop width at the foot of the menu).',
			kind: 'function',
		},
		onOpenSearch: {
			description: 'Called by the search field (desktop) or the search button (tablet and phone), to open the search.',
			kind: 'function',
		},
		onOpenNotifications: {
			description: 'Called by the bell beside the logo on a desktop, to open the notifications panel. Below the desktop width the bell leads to "Meldingen".',
			kind: 'function',
		},
		onOpenCard: {
			description: 'Called by the card button that a member has in place of the bell, to open their card over the page.',
			kind: 'function',
		},
		tabBarSlotRef: {
			description: 'Gets the element at the top of the tab bar\'s card where the open page\'s header puts its buttons below the desktop width (DashboardShell keeps it for the header). Leave it out where no page is shown, as in a story of the menu.',
			kind: 'ref',
		},
	},
};
