// Storybook stories for ConventionDocuments: the tab "Documenten" of a convention with the documents of its two editions,
// two of them marked for the staff, as someone who may change Cons sees it (Default). Mock Service Worker answers its
// saves: an upload, a renamed, moved or marked document, and a removed one with its file.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { LOADED_CONVENTION } from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview.stories';

import ConventionDocuments from './ConventionDocuments';

const meta: Meta<typeof ConventionDocuments> = {
	title: 'Dashboard/Cons/ConventionDocuments',
	component: ConventionDocuments,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.post('*/storage/v1/object/convention-documents/*', () => HttpResponse.json({ Key: 'convention-documents/12/upload.pdf' })),
			http.delete('*/storage/v1/object/convention-documents', () => HttpResponse.json([])),
			http.post('*/rest/v1/convention_documents', () => new HttpResponse(null, { status: 201 })),
			http.patch('*/rest/v1/convention_documents', () => new HttpResponse(null, { status: 204 })),
			http.delete('*/rest/v1/convention_documents', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: 'The tab "Documenten" of a convention: the documents of its editions under the name of each edition in small grey capitals with their count, newest edition first, searched by name and narrowed to one edition, each opening its file. With edit access to Cons a file is uploaded here from a slim bar above the list, to the edition chosen or else the next one, and in a document\'s ⋯ menu it is renamed, moved to another edition, marked for the staff or removed.',
			},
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
