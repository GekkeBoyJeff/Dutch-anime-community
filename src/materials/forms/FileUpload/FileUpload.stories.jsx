import { fn } from 'storybook/test';

import FileUpload from './FileUpload';

const meta = {
	title: 'Forms/FileUpload',
	component: FileUpload,
	args: {
		onFiles: fn(),
	},
};

export default meta;

export const Default = {
	args: {
		label: 'Sleep foto’s hierheen of klik om te kiezen',
		description: 'JPG, PNG, WebP of SVG, tot 10 MB per foto',
		accept: 'image/*',
		multiple: true,
	},
};

// With a button-styled line under the hint, for a single file.
export const WithButton = {
	args: {
		label: 'Sleep een bestand hierheen',
		description: 'Een foto of pdf, hooguit 10 MB',
		buttonLabel: 'Kies een bestand',
		accept: 'image/*,application/pdf',
	},
};

// One slim line above a list of files, read as one sentence.
export const Bar = {
	args: {
		variant: 'bar',
		label: 'Sleep een bestand hierheen',
		buttonLabel: 'kies een bestand',
		description: 'PDF, Word of een foto, tot 10 MB',
		accept: '.pdf,.doc,.docx,image/*',
	},
};
