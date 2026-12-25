import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';
import Switch from '@/materials/forms/Switch/Switch';
import { BLOCK_MENU_ITEMS } from '@/modules/content/contentStoryData';
import BlockTypedField from '@/modules/content/pages/PageEditorPage/BlockTypedField/BlockTypedField';
import PageEditorPanelGroup from '@/modules/content/pages/PageEditorPage/PageEditorPanelGroup/PageEditorPanelGroup';

import PageEditorPanel from './PageEditorPanel';

const meta: Meta<typeof PageEditorPanel> = {
	title: 'Dashboard/Content/PageEditorPanel',
	component: PageEditorPanel,
	parameters: {
		column: 4,
	},
	args: {
		tile: { icon: 'settings' },
		title: 'Pagina',
		text: 'Titel, adres, menu en hoe hij gedeeld wordt',
	},
	// The fields are JSX children, so the render puts two groups of them inside; everything else comes from args.
	render: (args) => (
		<PageEditorPanel {...args}>
			<PageEditorPanelGroup title="Pagina">
				<BlockTypedField
					label="Titel"
					max={60}
					value="Over DAC"
					disabled={false}
					onValueChange={fn()}
				/>
			</PageEditorPanelGroup>
			<PageEditorPanelGroup
				title="Zichtbaar"
				text="Uit: de pagina is weg en het adres geeft een nette melding."
			>
				<Switch
					size="compact"
					label="Op de site"
					checked
					onCheckedChange={fn()}
				/>
			</PageEditorPanelGroup>
		</PageEditorPanel>
	),
};

export default meta;

type Story = StoryObj<typeof PageEditorPanel>;

export const Default: Story = {};

export const Block: Story = {
	args: {
		tile: { definition: mediaTextEditor },
		title: mediaTextEditor.label,
		text: 'Anime is leuker met z’n allen.',
		ariaLabel: `Velden van ${mediaTextEditor.label}`,
		menuItems: BLOCK_MENU_ITEMS,
	},
};
