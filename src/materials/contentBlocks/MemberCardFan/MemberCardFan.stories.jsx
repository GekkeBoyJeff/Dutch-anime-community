import MemberCardFan from './MemberCardFan';
import { memberCardFanEditor } from './MemberCardFan.editor';

const meta = {
	title: 'ContentBlocks/Tekst/MemberCardFan',
	component: MemberCardFan,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: memberCardFanEditor.startProps,
};
