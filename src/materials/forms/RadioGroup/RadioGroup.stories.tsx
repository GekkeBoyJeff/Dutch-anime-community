import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage } from '@/materials/basics/Media/Media.stories';

import RadioGroup from './RadioGroup';

const meta: Meta<typeof RadioGroup> = {
	title: 'Forms/RadioGroup',
	component: RadioGroup,
	parameters: {
		docs: {
			description: {
				component:
					'A set of choices of which one can be selected: dots, option cards, option cards side by side, boxes of equal width with only their words, the rows of one list, round pictures in a row, or icons over their word. Name the group with ariaLabel.',
			},
		},
	},
	args: {
		ariaLabel: 'Hoe was het?',
		value: 'good',
		items: [
			{
				value: 'very-good',
				label: 'Heel goed, ik kom terug',
			},
			{
				value: 'good',
				label: 'Goed',
			},
			{
				value: 'okay',
				label: 'Gaat wel',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof RadioGroup>;

export const Default: Story = {};

// One choice from a few, each with a line under it.
export const Cards: Story = {
	args: {
		ariaLabel: 'Blok',
		variant: 'card',
		value: 'sunday',
		items: [
			{
				value: 'sunday',
				label: 'Zondag 14:00 – 16:00',
				description: 'Eén blok',
			},
			{
				value: 'saturday',
				label: 'Zaterdag 14:00 – 18:00',
				description: 'Twee blokken',
			},
		],
	},
};

// Cards with a picture: the one an event gets, or one still to upload, which says what is wrong with the last file.
export const CardsWithMedia: Story = {
	args: {
		ariaLabel: 'Afbeelding',
		variant: 'card',
		value: 'convention',
		items: [
			{
				value: 'convention',
				label: 'De afbeelding van Dutch Comic Con',
				description: 'Het logo van de conventie, op zijn kleur.',
				media: { src: demoImage.src },
			},
			{
				value: 'own',
				label: 'Een eigen foto uploaden',
				error: 'plattegrond.pdf is geen foto. Kies een JPG of PNG.',
				icon: 'upload',
			},
		],
	},
};

// Cards with the logo or the letters of a con before the text and the dot at the end.
export const CardsWithLetterMark: Story = {
	args: {
		ariaLabel: 'Conventie',
		variant: 'card',
		dotPosition: 'end',
		value: 'dcc',
		items: [
			{
				value: 'dcc',
				label: 'Dutch Comic Con',
				description: '9 edities · Jaarbeurs Utrecht',
				letterMark: {
					value: 'DCC',
					tone: 'plum',
				},
			},
			{
				value: 'abunai',
				label: 'Abunai!',
				description: '3 edities · Koningshof, Veldhoven',
				letterMark: {
					value: 'AB',
					tone: 'teal',
				},
			},
		],
	},
};

// The rows of one list, each with a line under it: in a box from the tablet up, flat on a phone.
export const List: Story = {
	args: {
		ariaLabel: 'Welke afsluiting krijg jij',
		variant: 'list',
		value: 'own',
		items: [
			{
				value: 'everyone',
				label: 'Die van DAC',
				description: 'Groetjes, Name Surname · Dutch Anime Community',
			},
			{
				value: 'own',
				label: 'Mijn eigen',
				description: 'Alleen voor jouw antwoorden',
			},
		],
	},
};

// Cards side by side, each with an icon: choosing what kind of event to make.
export const CardsInColumns: Story = {
	args: {
		ariaLabel: 'Soort',
		variant: 'card',
		columns: 3,
		value: 'meetup',
		items: [
			{
				value: 'online',
				label: 'Online',
				description: 'Eén ding in Discord',
				icon: 'tv',
			},
			{
				value: 'meetup',
				label: 'Meetup',
				description: 'Ergens in het land',
				icon: 'user',
			},
			{
				value: 'con',
				label: 'Con',
				description: 'Stand of events',
				icon: 'ticket',
			},
		],
	},
};

// Boxes of equal width with only their words: a score from 1 to 5.
export const Boxes: Story = {
	args: {
		ariaLabel: 'Hoe vond je de stand?',
		variant: 'box',
		value: '4',
		items: ['1', '2', '3', '4', '5'].map((score) => ({
			value: score,
			label: score,
		})),
	},
};

// Round pictures in two groups, such as your own photo or a drawing.
export const Faces: Story = {
	args: {
		ariaLabel: 'Foto op je kaart',
		variant: 'face',
		value: 'own',
		items: [
			{
				value: 'own',
				label: 'Jij',
				heading: 'Discord',
				media: {
					src: '/media/demo-avatar.jpg',
				},
			},
			{
				value: 'waving',
				label: 'Zwaait',
				heading: 'Amelia',
				media: {
					src: '/media/amelia-zwaait.webp',
				},
			},
			{
				value: 'peeking',
				label: 'Gluurt',
				media: {
					src: '/media/amelia-gluurt.webp',
				},
			},
		],
	},
};

// An icon over its word, four in a row.
export const Tiles: Story = {
	args: {
		ariaLabel: 'Icoon',
		variant: 'tile',
		value: 'car',
		items: [
			{
				value: 'info',
				label: 'Info',
				icon: 'info',
			},
			{
				value: 'door',
				label: 'Ingang',
				icon: 'door',
			},
			{
				value: 'car',
				label: 'Reizen',
				icon: 'car',
			},
			{
				value: 'clock',
				label: 'Tijden',
				icon: 'clock',
			},
			{
				value: 'warning',
				label: 'Regels',
				icon: 'warning',
			},
		],
	},
};
