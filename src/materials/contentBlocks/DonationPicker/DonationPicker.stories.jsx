import DonationPicker from './DonationPicker';
import { donationPickerEditor } from './DonationPicker.editor';

const meta = {
	title: 'ContentBlocks/Formulieren/DonationPicker',
	component: DonationPicker,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: donationPickerEditor.startProps,
};
