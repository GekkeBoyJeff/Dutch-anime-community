'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { buildPostUrl } from '@/lib/urls/buildContentUrls';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import type { PostListRow } from '@/modules/content/data/posts';
import { postsQuery } from '@/modules/content/data/posts';

import NewPostDialog from './NewPostDialog';

// One post as a row of the list: its title as a link to the post, its kind, its status and its date.
const buildPostRow = (post: PostListRow): DataTableItem => ({
	id: post.id,
	cells: [
		{
			kind: 'title',
			value: post.title,
			url: buildPostUrl(post.id),
			summary: `${post.kind} · ${post.date}`,
		},
		{
			kind: 'text',
			value: post.kind,
		},
		{
			kind: 'tag',
			value: post.status.value,
			tone: post.status.tone,
		},
		{
			kind: 'text',
			value: post.date,
		},
	],
});

/**
 * PostsPage is "Inhoud › Posts", at /dashboard/inhoud/posts/: every post with its kind, status and date; a row opens
 * the post. The editors write and publish posts themselves.
 */
const PostsPage = () => {
	const posts = useQuery(postsQuery());
	const [isNewOpen, setIsNewOpen] = useState(false);

	return (
		<>
			<DashboardPage
				actions={[
					{
						value: 'Nieuwe post',
						icon: 'plus',
						onClick: () => setIsNewOpen(true),
					},
				]}
				query={posts}
				failedText="De posts zijn niet geladen."
			>
				{(rows) => (
					<>
						{rows.length === 0 && (
							<EmptyState
								amelia="peeking"
								text="Nog geen posts."
							/>
						)}

						{rows.length > 0 && (
							<DataTable
								columns={[
									{
										heading: 'Post',
									},
									{
										heading: 'Soort',
										isDetail: true,
									},
									{
										heading: 'Status',
									},
									{
										heading: 'Datum',
										isDetail: true,
									},
								]}
								items={rows.map(buildPostRow)}
							/>
						)}
					</>
				)}
			</DashboardPage>

			<NewPostDialog
				open={isNewOpen}
				onClose={() => setIsNewOpen(false)}
			/>
		</>
	);
};

export default PostsPage;
