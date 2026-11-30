// Storybook stories for the CardGrid block: four cards with an icon (Default, as a new block starts in the page
// editor), three numbered steps with a button (Numbered), and two cards with a code (TwoColumns).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CardGrid from './CardGrid';
import { cardGridEditor } from './CardGrid.editor';

const meta: Meta<typeof CardGrid> = {
	title: 'ContentBlocks/Kaarten/CardGrid',
	component: CardGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A head above cards in rows of two, three or four. A card has a title, a sentence or two and, when it has one, its number, an icon or a short code above the title and a button at the bottom.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CardGrid>;

export const Default: Story = {
	args: cardGridEditor.startProps,
};

export const Numbered: Story = {
	args: {
		heading: {
			label: 'Melden',
			title: 'Iets gezien wat niet klopt?',
			intro: 'Meld het, ook als je twijfelt. Liever een melding te veel dan te weinig.',
		},
		columns: 3,
		isNumbered: true,
		items: [
			{
				title: 'Meld het in #melden',
				text: 'Of stuur een ticket met /help. Je mag het ook op de stand tegen iemand van het team zeggen.',
				action: {
					value: 'Naar #melden',
					url: 'https://discord.gg/dutchanimecommunity',
					target: '_blank',
					icon: 'arrow-up-right',
				},
			},
			{
				title: 'Een yakuza kijkt ernaar',
				text: 'Meestal dezelfde dag. Alleen het moderatieteam ziet je melding.',
			},
			{
				title: 'Je hoort wat er is gedaan',
				text: 'Niet altijd alle details, wel of het is opgelost.',
			},
		],
	},
};

export const TwoColumns: Story = {
	args: {
		heading: {
			label: 'Commands',
			title: 'Wat je me kunt vragen.',
			intro: 'Typ ze in een kanaal op Discord. Supporters met Kyoudai krijgen er een eigen command bij.',
		},
		columns: 2,
		items: [
			{
				code: '/kaart',
				title: 'Laat je ledenkaart zien',
				text: 'Met je naam, je rol en hoe vaak je bij de stand was.',
			},
			{
				code: '/agenda',
				title: 'Wat er deze week is',
				text: 'De watchparty, de gamenight en de volgende meetup.',
			},
			{
				code: '/help',
				title: 'Hulp van het team',
				text: 'Opent een ticket. Een yakuza helpt je verder.',
			},
			{
				code: '/knuffel',
				title: 'Een knuffel van Amelia',
				text: 'Voor als je dag wel wat liever mag.',
			},
		],
	},
};
