// Storybook stories for BlockTypedField: the title of a block with its count against the most it may hold (Default),
// and an intro of a few lines (Multiline).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import BlockTypedField from './BlockTypedField';

const meta: Meta<typeof BlockTypedField> = {
	title: 'Dashboard/Content/BlockTypedField',
	component: BlockTypedField,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'A field you type in, in the page editor, with how many characters it holds against the most it may ("25 / 60") on the right of its name. Too long, or empty where it must be filled in, it turns red and says why at once.',
			},
		},
	},
	args: {
		label: 'Titel',
		max: 60,
		hint: 'Eén zin, met een punt.',
		value: 'Anime is leuker met z’n allen.',
		disabled: false,
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockTypedField>;

export const Default: Story = {};

export const Multiline: Story = {
	args: {
		label: 'Intro',
		max: 200,
		hint: undefined,
		isMultiline: true,
		value: 'Watchparty’s en gamenights op Discord, en samen naar de cons. Iedereen is welkom.',
	},
};
