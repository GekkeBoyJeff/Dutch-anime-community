'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { buildPostUrl } from '@/lib/urls/buildContentUrls';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import Hint from '@/materials/dashboard/Hint/Hint';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { PostListRow } from '@/modules/content/data/posts';
import { postsQuery, useAddPost } from '@/modules/content/data/posts';
import type { Enums } from '@/types/database.types';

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

type NewPostDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The kind of post chosen in it.
	kind: Enums<'post_kind'>;
	// Whether the post is being added.
	isPending: boolean;
	// Called with the kind that is chosen.
	onKindChange: (kind: Enums<'post_kind'>) => void;
	// Called when it closes.
	onClose: () => void;
	// Called by "Verder".
	onConfirm: () => void;
};

// "Nieuwe post" asks for the kind first: "Nieuws" (from DAC or with a partner, chosen in the post) or a "Bedankpost"
// after an event; under the two, how a post is written.
const NewPostDialog = ({
	open,
	kind,
	isPending,
	onKindChange,
	onClose,
	onConfirm,
}: NewPostDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Nieuwe post"
			confirmLabel="Verder"
			isConfirmPending={isPending}
			onConfirm={onConfirm}
		>
			<RadioGroup
				variant="card"
				columns={2}
				ariaLabel="Soort post"
				value={kind}
				onValueChange={(value) => onKindChange(value as Enums<'post_kind'>)}
				items={[
					{
						value: 'news',
						label: 'Nieuws',
						description: 'Van DAC, of samen met een partner',
						icon: 'file',
					},
					{
						value: 'thank_you',
						label: 'Bedankpost',
						description: 'Na een evenement, met de cijfers en de staff',
						icon: 'heart-filled',
					},
				]}
			/>
			<Hint text="Je schrijft de post zoals hij op de site komt: de foto, de titel, de korte beschrijving en de tekst, in die volgorde. Of hij van DAC is of met een partner, en of die ervoor betaalt, kies je naast de post." />
		</Modal>
	);
};

/**
 * PostsPage is "Inhoud › Posts", at /dashboard/inhoud/posts/: every post with its kind, status and date; a row opens
 * the post. The editors write and publish posts themselves.
 *
 * Once a post is added, its editor opens.
 */
const PostsPage = () => {
	const posts = useQuery(postsQuery());
	const router = useRouter();
	const addPost = useAddPost();
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [newKind, setNewKind] = useState<Enums<'post_kind'>>('news');

	const handleAddPost = () => addPost.mutate(newKind, {
		onSuccess: (postId) => router.push(buildPostUrl(postId)),
	});

	return (
		<>
			<DashboardPage
				actions={[
					{
						value: 'Nieuwe post',
						icon: 'plus',
						onClick: () => {
							setNewKind('news');
							setIsNewOpen(true);
						},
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
				kind={newKind}
				isPending={addPost.isPending}
				onKindChange={setNewKind}
				onClose={() => setIsNewOpen(false)}
				onConfirm={handleAddPost}
			/>
		</>
	);
};

export default PostsPage;
