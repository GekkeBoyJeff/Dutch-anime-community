// Storybook stories for the LogoRows block: Default is a new block, the names until logos are uploaded; WithLogos the two
// rows of Over DAC, where three cons have a demo logo; OnHome the single row on Home.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import LogoRows from './LogoRows';
import type { LogoRowsItem } from './LogoRows';
import { logoRowsEditor } from './LogoRows.editor';

// The demo logos in .storybook/public/media, by the con they stand in for.
const DEMO_LOGOS: Record<string, string> = {
	'Heroes Made in Asia': '/media/demo-logo-heroes-made-in-asia.svg',
	AnimeCon: '/media/demo-logo-animecon.svg',
	Castlefest: '/media/demo-logo-castlefest.svg',
};

const startItems = (logoRowsEditor.startProps?.items ?? []) as LogoRowsItem[];
const itemsWithLogos: LogoRowsItem[] = startItems.map((item) => {
	const src = DEMO_LOGOS[item.name];

	return src ? { ...item, media: { src } } : item;
});

const meta: Meta<typeof LogoRows> = {
	title: 'ContentBlocks/Beeld/LogoRows',
	component: LogoRows,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A section head with the logos of a list of organisations (the cons DAC goes to) sliding past in two rows that move the opposite way, or in one row on Home. A logo stops and grows under the pointer; without a logo the name shows.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof LogoRows>;

export const Default: Story = {
	args: logoRowsEditor.startProps,
};

export const WithLogos: Story = {
	args: {
		...logoRowsEditor.startProps,
		items: itemsWithLogos,
	},
};

export const OnHome: Story = {
	args: {
		...WithLogos.args,
		layout: 'strip',
	},
};
