import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Content from '@/materials/basics/Content/Content';

import QueryContent from './QueryContent';

const meta: Meta<typeof QueryContent<string>> = {
	title: 'Dashboard/QueryContent',
	component: QueryContent,
	args: {
		failedText: 'Je evenementen zijn niet geladen.',
		query: {
			status: 'success',
			data: 'Wat het deel laat zien zodra zijn gegevens er zijn: een lijst, een kaart of een paar regels tekst.',
			refetch: fn(),
		},
	},
	// What the part draws is a function of its data, so the render puts one text in; everything else comes from args.
	render: (args) => (
		<QueryContent {...args}>
			{(text) => (
				<Content
					size="small"
					value={text}
				/>
			)}
		</QueryContent>
	),
};

export default meta;

type Story = StoryObj<typeof QueryContent<string>>;

export const Default: Story = {};
