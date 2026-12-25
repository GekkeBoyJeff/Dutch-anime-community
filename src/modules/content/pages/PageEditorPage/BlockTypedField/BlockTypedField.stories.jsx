import { fn } from 'storybook/test';

import BlockTypedField from './BlockTypedField';

const meta = {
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

export const Default = {};

export const Multiline = {
	args: {
		label: 'Intro',
		max: 200,
		hint: undefined,
		isMultiline: true,
		value: 'Watchparty’s en gamenights op Discord, en samen naar de cons. Iedereen is welkom.',
	},
};
