import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Title from '@/materials/basics/Title/Title';

import DashboardPanel from './DashboardPanel';

const meta: Meta<typeof DashboardPanel> = {
	title: 'Dashboard/DashboardPanel',
	component: DashboardPanel,
	parameters: {
		dashboardFrame: true,
	},
	// The panel holds a page, which is JSX, so the render puts a title and a line of text in it.
	render: (args) => (
		<DashboardPanel {...args}>
			<Title
				value="Meldingen"
				size={2}
				element="h1"
			/>
			<p className="body">Hier staat de pagina.</p>
		</DashboardPanel>
	),
};

export default meta;

type Story = StoryObj<typeof DashboardPanel>;

export const Default: Story = {};
