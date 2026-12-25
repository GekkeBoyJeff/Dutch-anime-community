import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import FieldSet from './FieldSet';

const meta: Meta<typeof FieldSet> = {
	title: 'Forms/FieldSet',
	component: FieldSet,
	args: {
		legend: 'Wanneer en waar',
	},
	// The fields are JSX children, so the render puts one Field inside; everything else comes from args.
	render: (args) => (
		<FieldSet {...args}>
			<Field
				name="name"
				label="Naam"
			>
				<TextInput defaultValue="Samen naar de bios" />
			</Field>
		</FieldSet>
	),
};

export default meta;

type Story = StoryObj<typeof FieldSet>;

export const Default: Story = {};

