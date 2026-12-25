import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextInput from '@/materials/forms/TextInput/TextInput';

import FieldWithButton from './FieldWithButton';

const meta: Meta<typeof FieldWithButton> = {
	title: 'Forms/FieldWithButton',
	component: FieldWithButton,
	args: {
		action: {
			value: 'Opslaan',
		},
	},
	// The field is a JSX child, so the render puts a TextInput inside.
	render: (args) => (
		<FieldWithButton {...args}>
			<TextInput
				size="small"
				placeholder="Schrijf wat er is afgesproken, met wie…"
				aria-label="Wat er is afgesproken"
			/>
		</FieldWithButton>
	),
};

export default meta;

type Story = StoryObj<typeof FieldWithButton>;

export const Default: Story = {};
