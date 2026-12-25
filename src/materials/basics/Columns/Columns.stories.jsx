import Column from '@/materials/basics/Column/Column';

import Columns from './Columns';

const meta = {
	title: 'Basics/Columns',
	component: Columns,
	parameters: {
		grid: true,
	},
};

export default meta;

// Columns only holds Column cells, which are JSX, so this one story builds them in a render.
export const Default = {
	render: (args) => (
		<Columns {...args}>
			<Column span={{ tablet: 4 }}>
				1 / 3
			</Column>
			<Column span={{ tablet: 4 }}>
				2 / 3
			</Column>
			<Column span={{ tablet: 4 }}>
				3 / 3
			</Column>
		</Columns>
	),
};
