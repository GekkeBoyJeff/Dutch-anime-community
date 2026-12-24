import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { CONS_PEOPLE, CONVENTIONS } from '@/modules/cons/pages/ConsPage/ConsPage.stories';

import ConventionPicker from './ConventionPicker';

const meta: Meta<typeof ConventionPicker> = {
	title: 'Dashboard/Cons/ConventionPicker',
	component: ConventionPicker,
	args: {
		value: null,
		onValueChange: fn(),
	},
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/conventions', () => HttpResponse.json(CONVENTIONS)),
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
		],
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConventionPicker>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [http.get('*/rest/v1/conventions', () => HttpResponse.json([]))],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
