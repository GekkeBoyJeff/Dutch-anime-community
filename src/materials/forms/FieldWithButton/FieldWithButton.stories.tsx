// Storybook stories for FieldWithButton: a line of what was agreed with "Opslaan" inside the field (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextInput from '@/materials/forms/TextInput/TextInput';

import FieldWithButton from './FieldWithButton';

const meta: Meta<typeof FieldWithButton> = {
	title: 'Forms/FieldWithButton',
	component: FieldWithButton,
	parameters: {
		docs: {
			description: {
				component: 'A one-line field with its one button inside it, at the end, such as a line of what was agreed and "Opslaan". The page keeps what is typed and saves it when the button is pressed.',
			},
		},
	},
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
