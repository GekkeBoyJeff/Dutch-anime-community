// Storybook stories for PageEditorPanelGroup: the group "Kop" of a block's fields, with its small title, a line under it
// and two fields (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import BlockTypedField from '@/materials/dashboard/content/BlockTypedField/BlockTypedField';

import PageEditorPanelGroup from './PageEditorPanelGroup';

const meta: Meta<typeof PageEditorPanelGroup> = {
	title: 'Dashboard/Content/PageEditorPanelGroup',
	component: PageEditorPanelGroup,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'One group in a panel of the page editor: a small title, a line under it, and its fields one under the other, with a line between two groups.',
			},
		},
	},
	args: {
		title: 'Kop',
		text: 'Het woord boven de titel en de titel zelf.',
	},
	// The fields are JSX children, so the render puts two inside; everything else comes from args.
	render: (args) => (
		<PageEditorPanelGroup {...args}>
			<BlockTypedField
				label="Woord boven de titel"
				max={30}
				value="Community"
				disabled={false}
				onChange={fn()}
			/>
			<BlockTypedField
				label="Titel"
				max={60}
				value="Anime is leuker met z’n allen."
				disabled={false}
				onChange={fn()}
			/>
		</PageEditorPanelGroup>
	),
};

export default meta;

type Story = StoryObj<typeof PageEditorPanelGroup>;

export const Default: Story = {};
