import DownloadRows from './DownloadRows';
import { downloadRowsEditor } from './DownloadRows.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/DownloadRows',
	component: DownloadRows,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: downloadRowsEditor.startProps,
};
