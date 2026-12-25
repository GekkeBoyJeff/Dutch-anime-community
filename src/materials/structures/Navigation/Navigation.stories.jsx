import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TEAM_FEATURED, WATCH_PARTY_FEATURED } from '@/materials/materialsStoryData';

import Navigation from './Navigation';

const meta: Meta<typeof Navigation> = {
	title: 'Structures/Navigation',
	component: Navigation,
	parameters: {
		layout: 'fullscreen',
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
				value: 'Home',
				text: 'De voorpagina van DAC',
				url: '/',
			},
			{
				value: 'Nieuws',
				text: 'Wat er speelt bij DAC',
				url: '/nieuws',
			},
			{
				value: 'Agenda',
				text: 'Meetups, online avonden en de cons',
				url: '/agenda',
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
					featured: WATCH_PARTY_FEATURED,
				},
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
					featured: TEAM_FEATURED,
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
