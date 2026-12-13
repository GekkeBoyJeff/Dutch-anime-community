// Storybook story for DashboardPanel: the white panel with a page's title and a line of text in it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Title from '@/materials/basics/Title/Title';

import DashboardPanel from './DashboardPanel';

const meta: Meta<typeof DashboardPanel> = {
	title: 'Dashboard/DashboardPanel',
	component: DashboardPanel,
	parameters: {
		layout: 'padded',
		dashboardFrame: true,
		docs: {
			description: {
				component: 'The white panel in the dashboard\'s frame that a page stands in (DashboardPage draws it), or the frame\'s own message when the page cannot be shown. In the frame it fills the rest of the height; a header that stands on the page colour stands above it.',
			},
		},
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
