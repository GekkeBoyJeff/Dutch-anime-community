// Storybook stories for the MediaText block: the text beside a large photo (Default, as a new block starts in the page
// editor), a drawing on a soft colour before the text with a card of facts (Reversed), and a small picture beside the
// text that only a desktop shows (SmallMedia).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MediaText from './MediaText';
import { mediaTextEditor } from './MediaText.editor';

const meta: Meta<typeof MediaText> = {
	title: 'ContentBlocks/Tekst/MediaText',
	component: MediaText,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A heading, text, facts and buttons on one side and a picture on the other, stacked on a phone. The picture is large (half the row, a photo or a cut-out drawing on a soft colour) or small (decoration beside the text, only on a desktop).',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MediaText>;

export const Default: Story = {
	args: mediaTextEditor.startProps,
};

export const Reversed: Story = {
	args: {
		heading: {
			label: 'Haar verhaal',
			title: 'Wie Amelia is.',
			intro: 'Wat we over haar weten, uit de geschiedenis van DAC.',
		},
		text: '<p>Amelia is er al sinds DAC nog Anime Fans Nederland heette.</p><p>Ze is door DAC zelf gebouwd en zit in elk kanaal op onze Discord.</p>',
		items: [
			{
				label: 'Wie',
				value: 'De mascotte van DAC, en de bot op onze Discord',
			},
			{
				label: 'Gebouwd door',
				value: 'DAC zelf',
			},
			{
				label: 'Waar',
				value: 'In elk kanaal op Discord, en hier op de site',
			},
		],
		media: {
			src: '/media/amelia-portret.webp',
			alt: 'Een portret van Amelia',
		},
		mediaTint: 'purple',
		isReversed: true,
	},
};

export const SmallMedia: Story = {
	args: {
		heading: {
			title: 'Kom erbij.',
			intro: 'Watchparty’s, meetups en samen naar de cons. Iedereen is welkom, ook als je nog niemand kent.',
		},
		actions: [
			{
				value: 'Word lid',
				url: '/word-lid/',
				icon: 'arrow-up-right',
			},
			{
				value: 'Bekijk de agenda',
				url: '/agenda/',
				variant: 'outline',
			},
		],
		media: {
			src: '/media/amelia-zwaait.webp',
			alt: '',
		},
		mediaSize: 'small',
	},
};
