import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import FileUpload from './FileUpload';

const meta: Meta<typeof FileUpload> = {
	title: 'Forms/FileUpload',
	component: FileUpload,
	parameters: {
		docs: {
			description: {
				component:
					'A drop area for files over a real file input. Files of the wrong type or size are refused and named.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FileUpload>;

export const Default: Story = {
	args: {
		label: 'Sleep foto’s hierheen of klik om te kiezen',
		description: 'JPG, PNG, WebP of SVG, tot 10 MB per foto',
		accept: 'image/*',
		multiple: true,
	},
};

// With a button-styled line under the hint, for a single file.
export const WithButton: Story = {
	args: {
		label: 'Sleep een bestand hierheen',
		description: 'Een foto of pdf, hooguit 10 MB',
		buttonLabel: 'Kies een bestand',
		accept: 'image/*,application/pdf',
	},
};
