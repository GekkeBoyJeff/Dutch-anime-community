import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Menu from './Menu';

const meta: Meta<typeof Menu> = {
	title: 'Components/Menu',
	component: Menu,
	parameters: {
		docs: {
			// An open menu floats over the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 240,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Menu>;

export const Default: Story = {
	args: {
		open: true,
		items: [
			{
				label: 'Aanpassen',
				icon: 'edit',
				url: '/dashboard/evenementen/plannen/?id=1',
			},
			{
				label: 'Dupliceren',
				icon: 'copy',
				shortcut: '⌘D',
				url: '/dashboard/evenementen/plannen/?kopie=1',
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				shortcut: '⌫',
			},
		],
	},
};

export const WithSetting: Story = {
	args: {
		open: true,
		items: [
			{
				label: 'Downloaden',
				icon: 'download',
				onClick: fn(),
			},
			{
				label: 'Staff ziet dit',
				icon: 'eye',
				description: 'Bij Informatie van Zomer 2027',
				checked: true,
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
	},
};

export const ActionsWithHeading: Story = {
	args: {
		open: true,
		heading: 'Toevoegen aan pagina 3',
		items: [
			{
				label: 'Eén keuze',
				icon: 'circle-dot',
				description: 'Rondjes, één antwoord',
				onClick: fn(),
			},
			{
				label: 'Cijfer',
				icon: 'star',
				description: 'Van 1 tot 5 of 1 tot 10',
				onClick: fn(),
			},
			{
				label: 'Open vraag',
				icon: 'text-cursor',
				description: 'Een tekstvak, kort of lang',
				onClick: fn(),
			},
		],
		actions: [
			{
				label: 'Pagina',
				icon: 'smartphone',
				description: 'Een nieuw scherm na pagina 3',
				onClick: fn(),
			},
		],
	},
};

export const Choice: Story = {
	args: {
		open: true,
		value: 'Lezen',
		items: [
			{ label: 'Bewerken' },
			{ label: 'Lezen' },
			{ label: 'Geen toegang' },
		],
		caption: 'Alleen de rollen die je mag geven',
	},
};

export const ChoiceWithActions: Story = {
	args: {
		open: true,
		heading: 'Afsluiting van deze mail',
		value: 'Die van DAC',
		items: [
			{ label: 'Die van DAC' },
			{ label: 'Mijn eigen' },
			{ label: 'Geen afsluiting' },
		],
		actions: [
			{
				label: 'Aanpassen in deze mail',
				icon: 'edit',
				onClick: fn(),
			},
			{
				label: 'Naar Afsluiting',
				icon: 'sliders',
				url: '/dashboard/berichten/afsluiting/',
			},
		],
	},
};

export const Colors: Story = {
	args: {
		open: true,
		value: 'Rood',
		items: [
			{
				label: 'Zwart',
				color: '#1f1620',
			},
			{
				label: 'Grijs',
				color: '#8a8490',
			},
			{
				label: 'Wit',
				color: '#ffffff',
			},
			{
				label: 'Rood',
				color: '#b8372e',
			},
			{
				label: 'Geel',
				color: '#f2c14e',
			},
			{
				label: 'Blauw',
				color: '#2f5da8',
			},
		],
	},
};

export const Sheet: Story = {
	args: {
		open: true,
		isSheet: true,
		triggerLabel: 'Meer acties voor dit gesprek',
		items: [
			{
				label: 'Markeren als ongelezen',
				icon: 'mail-unread',
				onClick: fn(),
			},
			{
				label: 'Archiveren',
				icon: 'archive',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
	},
	globals: {
		viewport: {
			value: 'phone',
			isRotated: false,
		},
	},
};
