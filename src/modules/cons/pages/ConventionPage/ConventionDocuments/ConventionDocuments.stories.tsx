import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import ConventionDocuments from './ConventionDocuments';

const meta: Meta<typeof ConventionDocuments> = {
	title: 'Dashboard/Cons/ConventionDocuments',
	component: ConventionDocuments,
	parameters: {
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/convention-documents/*', () => HttpResponse.json({ Key: 'convention-documents/12/upload.pdf' })),
			http.delete('*/storage/v1/object/convention-documents', () => HttpResponse.json([])),
			http.post('*/rest/v1/convention_documents', () => new HttpResponse(null, { status: 201 })),
			http.patch('*/rest/v1/convention_documents', () => new HttpResponse(null, { status: 204 })),
			http.delete('*/rest/v1/convention_documents', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
	},
};

export default meta;

type Story = StoryObj<typeof ConventionDocuments>;

export const Default: Story = {};
