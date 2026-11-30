import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Footer from './Footer';

const meta: Meta<typeof Footer> = {
	title: 'Structures/Footer',
	component: Footer,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The footer under every page, a white card below the page: the logo and name with Steun DAC, one sentence with round buttons to Discord, Instagram and TikTok, four groups of links (two by two on a phone), and the copyright with small links. All its content comes in through props.',
			},
		},
	},
	args: {
		brand: {
			title: 'Dutch Anime Community',
			src: '/media/dac-logo.svg',
		},
		actions: [
			{
				value: 'Steun DAC',
				url: '/steun-dac',
				variant: 'outline',
			},
		],
		about: 'De grootste anime community van Nederland. Gemaakt door vrijwilligers, sinds 2019.',
		socials: [
			{
				value: 'Discord',
				url: 'https://discord.gg/dutchanimecommunity',
				icon: 'discord',
			},
			{
				value: 'Instagram',
				url: 'https://www.instagram.com/dutchanimecommunity/',
				icon: 'instagram',
			},
			{
				value: 'TikTok',
				url: 'https://www.tiktok.com/@dutchanimecommunity',
				icon: 'tiktok',
			},
		],
		navColumns: [
			{
				title: 'Meedoen',
				links: [
					{
						value: 'Word lid',
						url: '/word-lid',
					},
					{
						value: 'Agenda',
						url: '/agenda',
					},
					{
						value: 'Op de con',
						url: '/op-de-con',
					},
					{
						value: 'Help mee',
						url: '/help-mee',
					},
				],
			},
			{
				title: 'DAC',
				links: [
					{
						value: 'Over DAC',
						url: '/over-dac',
					},
					{
						value: 'Het team',
						url: '/team',
					},
					{
						value: 'Nieuws',
						url: '/nieuws',
					},
					{
						value: 'Amelia',
						url: '/amelia',
					},
					{
						value: 'Steun DAC',
						url: '/steun-dac',
					},
				],
			},
			{
				title: 'Samenwerken',
				links: [
					{
						value: 'Partners',
						url: '/partners',
					},
					{
						value: 'Logo en foto’s',
						url: '/contact#logo-en-fotos',
					},
				],
			},
			{
				title: 'Afspraken',
				links: [
					{
						value: 'Regels en veiligheid',
						url: '/regels',
					},
					{
						value: 'Privacy',
						url: '/privacy',
					},
					{
						value: 'Contact',
						url: '/contact',
					},
				],
			},
		],
		legalLinks: [
			{
				value: 'Regels en veiligheid',
				url: '/regels',
			},
			{
				value: 'Privacy',
				url: '/privacy',
			},
			{
				value: 'Cookies',
				url: '/privacy#cookies',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof Footer>;

export const Default: Story = {};
