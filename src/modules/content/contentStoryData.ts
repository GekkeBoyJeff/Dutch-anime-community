import { fn } from 'storybook/test';

import type { MenuItem } from '@/materials/components/Menu/Menu';
import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';
import { pageHeaderEditor } from '@/materials/contentBlocks/PageHeader/PageHeader.editor';
import type { PageChange } from '@/modules/content/lib/pageChanges';
import type { PageBlock, PageSettings } from '@/modules/content/lib/pageVersion';
import { CON_EVENT } from '@/modules/events/eventsStoryData';
import type { Tables } from '@/types/database.types';

// The head of the page, as a new "Paginakop" starts.
export const HEADER_BLOCK: PageBlock = {
	id: 'kop',
	block: 'PageHeader',
	props: pageHeaderEditor.startProps as PageBlock['props'],
};

// "Tekst met beeld" as it is live, as a new one starts.
export const MEDIA_TEXT_BLOCK: PageBlock = {
	id: 'community',
	block: 'MediaText',
	props: mediaTextEditor.startProps as PageBlock['props'],
};

// The blocks as they are live.
export const LIVE_BLOCKS: PageBlock[] = [HEADER_BLOCK, MEDIA_TEXT_BLOCK];

// The ⋯ menu of a block, as the editor builds it for a block in the middle of the page (keys as on a Mac).
export const BLOCK_MENU_ITEMS: MenuItem[] = [
	{
		label: 'Dupliceren',
		icon: 'copy',
		shortcut: '⌘D',
		onClick: fn(),
	},
	{
		label: 'Omhoog',
		icon: 'arrow-up',
		shortcut: '⌥↑',
		onClick: fn(),
	},
	{
		label: 'Omlaag',
		icon: 'arrow-down',
		shortcut: '⌥↓',
		onClick: fn(),
	},
	{
		label: 'Verbergen',
		icon: 'eye-off',
		onClick: fn(),
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
		shortcut: '⌫',
		onClick: fn(),
	},
];

// Home's menu bar as it is stored, which every page without its own follows. Its picture is a file of the site that
// Storybook serves.
export const HOME_NAVIGATION: PageBlock['props'] = {
	brand: {
		title: 'Dutch Anime Community',
		src: '/media/dac-logo-cutout.svg',
	},
	login: {
		value: 'Inloggen',
		url: '/login',
	},
	items: [
		{
			value: 'Agenda',
			url: '/agenda',
		},
		{
			value: 'Over DAC',
			url: '/over-dac',
		},
		{
			value: 'Help mee',
			url: '/help-mee',
		},
	],
};

// The changes as findVersionChanges gives them for the draft of BlockList's stories against the live page.
export const PAGE_CHANGES: PageChange[] = [
	{
		key: 'community:heading.title',
		blockId: 'community',
		blockLabel: 'Tekst met beeld',
		blockTitle: 'Anime is leuker samen.',
		kind: 'changed',
		field: 'Kop: titel',
		before: 'Anime is leuker met z’n allen.',
		after: 'Anime is leuker samen.',
	},
	{
		key: 'vragen:added',
		blockId: 'vragen',
		blockLabel: 'Vragen',
		blockTitle: 'Vragen.',
		kind: 'added',
		after: 'Erbij, na Tekst met beeld',
	},
];

// The settings of "Over DAC" as the editor keeps them, the same in its draft and in the versions that were live.
export const PAGE_SETTINGS: PageSettings = {
	title: 'Over DAC',
	path: '/over-dac',
	description: 'Wie DAC is en wat we doen, online en in het echt.',
	shareImagePath: '',
	isVisible: true,
	activeMenuUrl: '/over-dac',
};

// The photos of the library, newest first, as the media table gives them. An uploaded photo is a file in the media
// bucket, whose address Storybook cannot answer; a path that starts with "/" is a file of the site itself, which
// Storybook serves, so every photo here is one of those.
export const MEDIA: Tables<'media'>[] = [
	{
		id: 3,
		path: '/media/dac-stand.webp',
		file_name: 'stand-animecon.jpg',
		alt: 'De stand van DAC op Animecon',
		event_id: 3,
		created_at: '2026-11-22T16:40:00Z',
		uploaded_by: 1,
	},
	{
		id: 2,
		path: '/media/demo.png',
		file_name: 'kerst-banner.png',
		alt: null,
		event_id: null,
		created_at: '2026-11-12T09:05:00Z',
		uploaded_by: 3,
	},
	{
		id: 1,
		path: '/media/demo-photo.jpg',
		file_name: 'meetup-groep.jpg',
		alt: 'Een groep leden op een meetup',
		event_id: null,
		created_at: '2026-10-04T18:30:00Z',
		uploaded_by: 1,
	},
];

// A news post of DAC about the coming meetup in Utrecht, not published yet, as the posts table gives it. Its photo is a
// file Storybook serves.
export const NEWS_POST: Tables<'posts'> = {
	id: 7,
	kind: 'news',
	status: 'draft',
	title: 'In maart naar Utrecht',
	intro: 'Op 14 maart spelen we een middag anime-quiz en bordspellen bij Utrecht Centraal. Iedereen is welkom.',
	body: '<p>Neem je favoriete spel mee, of kom gewoon kijken.</p><h2>Hoe het werkt</h2><ul><li>We beginnen om 13:00.</li><li>Om 15:00 is de quiz.</li></ul>',
	photo_path: '/media/demo.png',
	photo_paths: [],
	event_id: 2,
	is_with_partner: false,
	partner_name: null,
	partner_url: null,
	show_figures: true,
	show_photos: true,
	show_thanks: true,
	figures: [],
	thanks_names: [],
	slug: null,
	published_at: null,
	published_by: null,
	created_by: 1,
	updated_at: '2026-12-10T14:02:00Z',
};

// A news post with a partner who pays for it, published, with their name and site.
export const PARTNER_POST: Tables<'posts'> = {
	...NEWS_POST,
	id: 6,
	status: 'published',
	title: 'Samen naar de bios',
	event_id: null,
	is_with_partner: true,
	partner_name: 'Bioscoop Voorbeeld',
	partner_url: 'https://example.com',
	slug: 'samen-naar-de-bios',
	published_at: '2026-12-01T09:00:00Z',
	published_by: 1,
	updated_at: '2026-12-01T09:00:00Z',
};

// The paid partnership of that post as the post_partnerships table gives it: the amount in cents and the last day, far
// ahead so it stays live.
export const PARTNERSHIP_ROW = {
	amount_cents: 15000,
	live_until: '2099-01-31',
};

// A thank-you post after the con of today, with what choosing the con copied into it: three figures, two photos and two
// of the three first names of its staff.
export const THANK_YOU_POST: Tables<'posts'> = {
	...NEWS_POST,
	id: 5,
	kind: 'thank_you',
	title: `Bedankt, ${CON_EVENT.event.name}!`,
	intro: 'Een dag stand, honderden kaarten en een DAC Meet vol nieuwe gezichten.',
	body: '<p>Wat een dag. Dank aan iedereen die langskwam.</p>',
	photo_path: '/media/dcc-2024-groep.webp',
	photo_paths: ['/media/dcc-2024-groep.webp', '/media/dac-stand.webp'],
	event_id: CON_EVENT.event.id,
	figures: [
		{
			value: '412',
			label: 'kaarten gescand',
		},
		{
			value: '96',
			label: 'voor het eerst bij de stand',
		},
		{
			value: '3',
			label: 'van de staff',
		},
	],
	thanks_names: ['Second', 'Third'],
};

// A page Storybook serves in place of /voorbeeld/: the story of SiteFrame, on its own, as the frame of a story is.
export const SITE_PREVIEW_SRC = 'iframe.html?id=structures-siteframe--default&viewMode=story';
