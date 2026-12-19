import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextInput from '@/materials/forms/TextInput/TextInput';

import Field from './Field';

const meta: Meta<typeof Field> = {
	title: 'Forms/Field',
	component: Field,
	parameters: {
		docs: {
			description: {
				component:
					'One form field: a label, the control, and a hint or an error under it, or as a settings row (`layout="row"`) the label and the hint on the left and the control on the right, between two hairlines. It connects them for screen readers and runs the checks.',
			},
		},
	},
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

type Story = StoryObj<typeof Field>;

export const Default: Story = {};

// How many characters the field holds against the most it may.
export const Count: Story = {
	args: {
		count: {
			value: 12,
			max: 50,
		},
	},
};

// A settings row: the label and the hint on the left, the control on the right, between two hairlines.
export const Row: Story = {
	args: {
		label: 'Weergavenaam',
		description: 'Zo zien anderen je in het dashboard',
		layout: 'row',
	},
};
