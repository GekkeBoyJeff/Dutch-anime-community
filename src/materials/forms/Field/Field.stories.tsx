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
					'One form field: a label, the control, and a hint or an error under it. It connects them for screen readers and runs the checks.',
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

