'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { postsQuery, useAddPost } from '@/data/content/posts';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { Enums } from '@/types/database.types';

import '@/materials/dashboard/content/content.scss';

// "Inhoud › Posts", at /dashboard/inhoud/posts/: every post with its kind, status and date; a row opens the post. The
// editors write and publish posts themselves.

// "Nieuwe post" asks for the kind first: "Nieuws" (from DAC or with a partner, chosen in the post) or a "Bedankpost"
// after an event.
const PostsPage = () => {
	const posts = useQuery(postsQuery());
	const router = useRouter();
	const addPost = useAddPost();
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [newKind, setNewKind] = useState<Enums<'post_kind'>>('news');

	// Once the post is added, its editor opens.
	const handleAddPost = () => addPost.mutate(newKind, {
		onSuccess: (postId) => router.push(`/dashboard/inhoud/posts/post/?id=${postId}`),
	});

	return (
		<>
			<DashboardPage
				actions={[
					{
						value: 'Nieuwe post',
						icon: 'plus',
						iconPosition: 'end',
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
								items={rows.map((post): DataTableItem => ({
									id: post.id,
									cells: [
										{
											kind: 'title',
											value: post.title,
											url: `/dashboard/inhoud/posts/post/?id=${post.id}`,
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
								}))}
							/>
						)}
					</>
				)}
			</DashboardPage>

			<Modal
				open={isNewOpen}
				onClose={() => setIsNewOpen(false)}
				title="Nieuwe post"
				text="Je schrijft de post zoals hij op de site komt: de foto, de titel, de korte beschrijving en de tekst, in die volgorde. Of hij van DAC is of met een partner, en of die ervoor betaalt, kies je naast de post."
				confirmLabel="Verder"
				isConfirmDisabled={addPost.isPending}
				onConfirm={handleAddPost}
			>
				<RadioGroup
					variant="card"
					columns={2}
					ariaLabel="Soort post"
					value={newKind}
					onValueChange={(value) => setNewKind(value as Enums<'post_kind'>)}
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
			</Modal>
		</>
	);
};

export default PostsPage;
