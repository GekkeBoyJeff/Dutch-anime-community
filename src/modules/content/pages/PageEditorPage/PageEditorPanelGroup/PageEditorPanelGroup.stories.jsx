import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import BlockTypedField from '@/modules/content/pages/PageEditorPage/BlockTypedField/BlockTypedField';

import PageEditorPanelGroup from './PageEditorPanelGroup';

const meta: Meta<typeof PageEditorPanelGroup> = {
	title: 'Dashboard/Content/PageEditorPanelGroup',
	component: PageEditorPanelGroup,
	parameters: {
		column: 4,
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
				onValueChange={fn()}
			/>
			<BlockTypedField
				label="Titel"
				max={60}
				value="Anime is leuker met z’n allen."
				disabled={false}
				onValueChange={fn()}
			/>
		</PageEditorPanelGroup>
	),
};

export default meta;

type Story = StoryObj<typeof PageEditorPanelGroup>;

export const Default: Story = {};
