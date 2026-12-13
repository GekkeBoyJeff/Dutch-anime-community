// Storybook stories for FieldWithButton: a field of two lines for an answer with "Versturen" beside it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TextArea from '@/materials/forms/TextArea/TextArea';

import FieldWithButton from './FieldWithButton';

const meta: Meta<typeof FieldWithButton> = {
	title: 'Forms/FieldWithButton',
	component: FieldWithButton,
	parameters: {
		docs: {
			description: {
				component: 'A field with its one button beside it, at the end, such as an answer and "Versturen"; on a phone the button goes under it. The page keeps what is typed and saves it when the button is pressed.',
			},
		},
	},
	args: {
		action: {
			value: 'Versturen',
			icon: 'send',
		},
	},
	// The field is a JSX child, so the render puts a TextArea inside.
	render: (args) => (
		<FieldWithButton {...args}>
			<TextArea
				rows={2}
				placeholder="Schrijf een antwoord"
				aria-label="Antwoord"
			/>
		</FieldWithButton>
	),
};

export default meta;

type Story = StoryObj<typeof FieldWithButton>;

export const Default: Story = {};
