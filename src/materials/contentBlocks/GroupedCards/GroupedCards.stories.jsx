import GroupedCards from './GroupedCards';
import { groupedCardsEditor } from './GroupedCards.editor';

const meta = {
	title: 'ContentBlocks/Kaarten/GroupedCards',
	component: GroupedCards,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: groupedCardsEditor.startProps,
};
