import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import BlockTypedField from './BlockTypedField';

const meta: Meta<typeof BlockTypedField> = {
	title: 'Dashboard/Content/BlockTypedField',
	component: BlockTypedField,
	parameters: {
		column: 4,
	},
	args: {
		label: 'Titel',
		max: 60,
		hint: 'Eén zin, met een punt.',
		value: 'Anime is leuker met z’n allen.',
		disabled: false,
		onValueChange: fn(),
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
