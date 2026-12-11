// Storybook stories for FieldRow: two fields side by side, a start and an end time (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import FieldRow from './FieldRow';

const meta: Meta<typeof FieldRow> = {
	title: 'Forms/FieldRow',
	component: FieldRow,
	parameters: {
		docs: {
			description: {
				component: 'A few form fields side by side. A field that would get narrower than 8rem moves to the next line.',
			},
		},
	},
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

type Story = StoryObj<typeof FieldRow>;

export const Default: Story = {};
