import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import Pagination from './Pagination';

const meta: Meta<typeof Pagination> = {
	title: 'Components/Pagination',
	component: Pagination,
	parameters: {
		docs: {
			description: {
				component:
					'Page numbers with previous and next buttons, optional jumps to the first and last page, and "…" for long ranges.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Pagination>;

export const Default: Story = {
	args: {
		totalPages: 10,
		defaultPage: 1,
		siblingCount: 1,
		boundaryCount: 1,
		variant: 'button',
		hasControls: true,
		hasEdges: false,
	},
};

export const WithEdges: Story = {
	...Default,
	args: {
		...Default.args,
		defaultPage: 5,
		hasEdges: true,
	},
};

export const ManyPages: Story = {
	...Default,
	args: {
		...Default.args,
		totalPages: 24,
		defaultPage: 12,
		siblingCount: 2,
		boundaryCount: 2,
		hasEdges: true,
	},
};

export const FromItemCount: Story = {
	...Default,
	args: {
		...Default.args,
		totalPages: undefined,
		count: 137,
		pageSize: 25,
	},
};

// A hash href keeps the Storybook iframe on its own story; a real page passes `?page=2` here.
export const AsLinks: Story = {
	...Default,
	args: {
		...Default.args,
		variant: 'link',
	},
	render: (args) => (
		<Pagination
			{...args}
			getPageUrl={({ page }) => `#page=${page}`}
		/>
	),
};

export const Controlled: Story = {
	...Default,
	render: function Render(args) {
		const [page, setPage] = useState(1);

		return (
			<div style={{
				display: 'grid',
				justifyItems: 'start',
				gap: '1rem',
			}}>
				<p>Page {page} of {args.totalPages}</p>
				<Pagination
					{...args}
					page={page}
					onPageChange={(details) => setPage(details.page)}
				/>
			</div>
		);
	},
};
