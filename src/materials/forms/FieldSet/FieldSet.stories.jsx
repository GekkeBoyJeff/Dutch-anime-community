import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import FieldSet from './FieldSet';

const meta = {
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

export const Default = {};

