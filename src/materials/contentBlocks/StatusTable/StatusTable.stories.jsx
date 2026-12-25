import StatusTable from './StatusTable';
import { statusTableEditor } from './StatusTable.editor';

const meta = {
	title: 'ContentBlocks/Lijsten/StatusTable',
	component: StatusTable,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: statusTableEditor.startProps,
};
