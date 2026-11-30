import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Navigation from './Navigation';

const meta: Meta<typeof Navigation> = {
	title: 'Structures/Navigation',
	component: Navigation,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The site\'s top bar above the page: the logo and name, the pages in a white pill (Community and Over DAC open a menu), and Inloggen, Steun DAC and Word lid. On a phone and a tablet a Menu button opens the same pages as rows on white. All pages and links come in as props.',
			},
		},
		nextjs: {
			navigation: { pathname: '/' },
		},
	},
	args: {
		brand: {
			title: 'Dutch Anime Community',
			src: '/media/dac-logo.svg',
		},
		items: [
			{
				value: 'Agenda',
				url: '/agenda',
			},
			{
				value: 'Nieuws',
				url: '/nieuws',
			},
			{
				value: 'Community',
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
				url: '/op-de-con',
			},
			{
				value: 'Amelia',
				url: '/amelia',
			},
			{
				value: 'Over DAC',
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
