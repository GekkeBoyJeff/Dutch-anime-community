import TextInput from '@/materials/forms/TextInput/TextInput';

import Field from './Field';

const meta = {
	title: 'Forms/Field',
	component: Field,
	args: {
		name: 'displayName',
		label: 'Weergavenaam',
	},
	// The control is a JSX child, so the render puts one TextInput inside; everything else comes from args.
	render: (args) => (
		<Field {...args}>
			<TextInput placeholder="Name Surname" />
		</Field>
	),
};

export default meta;

export const Default = {};

// How many characters the field holds against the most it may.
export const Count = {
	args: {
		count: {
			value: 12,
			max: 50,
		},
	},
};

// A settings row: the label and the hint on the left, the control on the right, between two hairlines.
export const Row = {
	args: {
		label: 'Weergavenaam',
		description: 'Zo zien anderen je in het dashboard',
		layout: 'row',
	},
};
