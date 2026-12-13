// Storybook stories for MenuPanel: the phone and tablet menu, once with the site's pages and a group with a featured
// block, once with the dashboard's modules, the counts of their pages, the dot of a module with news and a sign-out
// button at the foot, whose pages unfold under their row on a tablet too (the layout 'list').

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MenuPanel from './MenuPanel';

const meta: Meta<typeof MenuPanel> = {
	title: 'Components/MenuPanel',
	component: MenuPanel,
	args: {
		id: 'menu-panel',
		open: true,
		onClose: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The phone and tablet menu that takes the place of the page under a top bar: every page a row with a dot, the pages of a group unfolding under its chevron on a phone and, in the layout with columns, in a second column on a tablet, and the buttons at the foot, which stay put while the rows scroll. It starts where the element around it ends and unfolds from there; the page you are on is marked with an ink dot. Navigation opens it on the site, with columns; the middle tab of DashboardMenu opens it on a phone and a tablet, as a list.',
			},
			// The open menu covers its frame, so each story gets a frame of its own on the docs page.
			story: {
				inline: false,
				iframeHeight: 640,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MenuPanel>;

export const Default: Story = {
	args: {
		items: [
			{
				value: 'Agenda',
				text: 'Meetups, online avonden en de cons',
				url: '/agenda',
			},
			{
				value: 'Nieuws',
				text: 'Wat er speelt bij DAC',
				url: '/nieuws',
			},
			{
				value: 'Community',
				text: 'De week, de regels en meehelpen',
				url: '/community',
				isActive: true,
				menu: {
					items: [
						{
							value: 'Community',
							text: 'Zo ziet een week bij DAC eruit',
							url: '/community',
						},
						{
							value: 'Regels en veiligheid',
							text: 'De huisregels en hoe je iets meldt',
							url: '/regels',
							isActive: true,
						},
						{
							value: 'Help mee',
							text: 'Stand, events, moderatie of de site',
							url: '/help-mee',
						},
					],
					featured: {
						imageUrl: '/media/amelia-knuffel.webp',
						caption: 'Elke vrijdag · 20:00',
						title: 'Watchparty in #cinema',
						text: 'Drie afleveringen, samen kijken en kletsen in de chat.',
						action: {
							value: 'Naar de agenda',
							url: '/agenda',
						},
					},
				},
			},
			{
				value: 'Op de con',
				text: 'Waar we staan en wat je bij de stand doet',
				url: '/op-de-con',
			},
			{
				value: 'Amelia',
				text: 'De mascotte van DAC en de bot op Discord',
				url: '/amelia',
			},
		],
		actions: [
			{
				value: 'Steun DAC',
				url: '/steun-dac',
				variant: 'outline',
			},
			{
				value: 'Inloggen',
				url: '/login',
				variant: 'secondary',
			},
		],
	},
	parameters: {
		nextjs: {
			navigation: { pathname: '/regels' },
		},
	},
};

export const Counts: Story = {
	args: {
		layout: 'list',
		items: [
			{
				value: 'Start',
				url: '/dashboard/',
			},
			{
				value: 'Evenementen',
				url: '/dashboard/evenementen/',
				hasNews: true,
				menu: {
					items: [
						{
							value: 'Overzicht',
							url: '/dashboard/evenementen/',
						},
						{
							value: 'Mijn aanmeldingen',
							url: '/dashboard/evenementen/aanmeldingen/',
						},
					],
				},
			},
			{
				value: 'Leden',
				url: '/dashboard/leden/',
				menu: {
					items: [
						{
							value: 'Iedereen',
							url: '/dashboard/leden/',
						},
						{
							value: 'Tickets',
							url: '/dashboard/leden/tickets/',
							count: 1,
						},
					],
				},
			},
			{
				value: 'Geld',
				url: '/dashboard/geld/',
				menu: {
					items: [
						{
							value: 'Overzicht',
							url: '/dashboard/geld/',
						},
						{
							value: 'Declaraties',
							url: '/dashboard/geld/declaraties/',
							count: 3,
							isActive: true,
						},
					],
				},
			},
			{
				value: 'Jij',
				url: '/dashboard/jij/',
				menu: {
					items: [
						{
							value: 'Overzicht',
							url: '/dashboard/jij/',
						},
						{
							value: 'Gegevens',
							url: '/dashboard/jij/gegevens/',
						},
					],
				},
			},
		],
		actions: [
			{
				value: 'Uitloggen',
				variant: 'secondary',
				onClick: fn(),
			},
		],
	},
	parameters: {
		nextjs: {
			navigation: { pathname: '/dashboard/geld/declaraties/' },
		},
	},
};
