import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import FieldRow from './FieldRow';

const meta = {
	title: 'Forms/FieldRow',
	component: FieldRow,
	// The fields are JSX children, so the render puts two Fields inside.
	render: (args) => (
		<FieldRow {...args}>
			<Field label="Begint om">
				<TextInput
					type="time"
					size="small"
					icon="clock"
					defaultValue="14:00"
				/>
			</Field>
			<Field label="Tot">
				<TextInput
					type="time"
					size="small"
					icon="clock"
					defaultValue="17:00"
				/>
			</Field>
		</FieldRow>
	),
};

export default meta;

export const Default = {};
