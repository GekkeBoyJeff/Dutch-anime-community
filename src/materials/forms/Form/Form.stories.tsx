import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Button from '@/materials/basics/Button/Button';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import Form from './Form';

const meta: Meta<typeof Form> = {
	title: 'Forms/Form',
	component: Form,
	parameters: {
		docs: {
			description: {
				component:
					'A form that checks its Fields before it submits. When all are valid, onSubmit receives the values by Field name.',
			},
		},
	},
	// The fields and the button are JSX children, so the render puts one Field and a submit Button inside;
	// everything else comes from args.
	render: (args) => (
		<Form {...args}>
			<Field
				name="email"
				label="E-mail"
			>
				<TextInput
					type="email"
					required
					placeholder="je@voorbeeld.nl"
				/>
			</Field>
			<Button
				type="submit"
				value="Versturen"
			/>
		</Form>
	),
};

export default meta;

type Story = StoryObj<typeof Form>;

export const Default: Story = {};

// An error from a server, shown under the Field with the same name.
