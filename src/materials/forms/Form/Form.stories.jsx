import { fn } from 'storybook/test';

import Button from '@/materials/basics/Button/Button';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import Form from './Form';

const meta = {
	title: 'Forms/Form',
	component: Form,
	args: {
		onSubmit: fn(),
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

export const Default = {};

// An error from a server, shown under the Field with the same name.
