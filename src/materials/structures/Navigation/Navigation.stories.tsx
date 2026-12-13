// Storybook stories for Navigation: the site's top bar with all its pages, two of them opening a menu.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Navigation from './Navigation';

const meta: Meta<typeof Navigation> = {
	title: 'Structures/Navigation',
	component: Navigation,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The site\'s top bar above the page: the logo and name, the pages in a white pill (Community and Over DAC open a menu), and Inloggen (Dashboard for whoever is signed in, a moment after the page has drawn), Steun DAC and Word lid. On a phone and a tablet a round button with a hamburger opens the same pages in the white panel, with a line under each name; Community and Over DAC open in place on a phone and in a second column on a tablet. All pages and links come in as props.',
			},
		},
		nextjs: {
			navigation: { pathname: '/' },
		},
	},
	args: {
		brand: {
			title: 'Dutch Anime Community',
			src: '/media/dac-logo-cutout.svg',
		},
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
			{
				value: 'Over DAC',
				text: 'Wie we zijn, steun, partners en contact',
				url: '/over-dac',
				menu: {
					items: [
						{
							value: 'Over DAC',
							text: 'Waar we vandaan komen, wie beslist en het team',
							url: '/over-dac',
						},
						{
							value: 'Steun DAC',
							text: 'Wat DAC kost en waar het geld heen gaat',
							url: '/steun-dac',
						},
						{
							value: 'Voor cons en partners',
							text: 'DAC op je con of bij je project',
							url: '/partners',
						},
						{
							value: 'Contact',
							text: 'Vragen, pers, logo en foto’s',
							url: '/contact',
						},
					],
					featured: {
						faces: [
							{
								src: '/media/demo-avatar.jpg',
							},
							{
							},
							{
								src: '/media/demo-avatar.jpg',
							},
							{
							},
							{
								src: '/media/demo-avatar.jpg',
							},
						],
						caption: 'Het team',
						title: 'Iedereen met een rol',
						text: 'Leiding, yakuza, standcrew en events. Allemaal vrijwilligers.',
						action: {
							value: 'Bekijk het team',
							url: '/over-dac',
						},
					},
				},
			},
		],
		login: {
			value: 'Inloggen',
			url: '/login',
		},
		dashboard: {
			value: 'Dashboard',
			url: '/dashboard/',
		},
		support: {
			value: 'Steun DAC',
			url: '/steun-dac',
		},
		action: {
			value: 'Word lid',
			url: '/word-lid',
		},
	},
};

export default meta;

type Story = StoryObj<typeof Navigation>;

export const Default: Story = {};
