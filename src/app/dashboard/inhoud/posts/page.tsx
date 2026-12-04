'use client';

// 'use client' makes this page also run in the browser: it loads the posts there, with the signed-in member's session.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatEdited } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { Database } from '@/types/database.types';

import '../inhoud.scss';

// "Inhoud › Posts", at /dashboard/inhoud/posts/: every post with its kind, status and date; a row opens the post. The
// redactie writes and publishes posts themselves.

type PostKind = Database['public']['Enums']['post_kind'];

// One post as the list shows it.
type PostRow = {
	id: number;
	title: string;
	kind: string;
	status: { value: string; tone: TagTone };
	date: string;
};

// The day a partnership post goes offline, for "Live tot 12 dec".
const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

// Loads every post, newest change first, as rows: the kind as the dashboard says it ("Nieuws · samenwerking"; the
// word "betaald" stays out of lists), its status and its date.
const loadPosts = async (): Promise<PostRow[]> => {
	const { data, error } = await getSupabase()
		.from('posts')
		.select('id, kind, status, title, is_with_partner, updated_at, published_at, post_partnerships (live_until)')
		.order('updated_at', { ascending: false });

	if (error) {
		throw error;
	}

	return data.map((post) => {
		const partnership = post.post_partnerships;
		let kind = 'Nieuws';
		let status: PostRow['status'] = {
			value: 'Concept',
			tone: 'yellow',
		};

		if (post.kind === 'thank_you') {
			kind = 'Bedankpost';
		} else if (partnership) {
			kind = 'Nieuws · samenwerking';
		} else if (post.is_with_partner) {
			kind = 'Nieuws · met een partner';
		}

		if (post.status === 'published') {
			status = {
				value: partnership ? `Live tot ${DAY_FORMAT.format(new Date(partnership.live_until)).replace('.', '')}` : 'Live',
				tone: 'good',
			};
		} else if (post.status === 'ended') {
			status = {
				value: 'Offline',
				tone: 'expired',
			};
		}

		return {
			id: post.id,
			title: post.title || 'Zonder titel',
			kind,
			status,
			date: formatEdited(post.published_at ?? post.updated_at),
		};
	});
};

// "Nieuwe post" asks for the kind first: "Nieuws" (from DAC or with a partner, chosen in the post) or a "Bedankpost"
// after an event.
const PostsPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const { modules, ownModule } = useDashboard();
	const [posts, setPosts] = useState<PostRow[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [newKind, setNewKind] = useState<PostKind>('news');

	const showPosts = useCallback(() => {
		loadPosts()
			.then(setPosts)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showPosts();
	}, [showPosts]);

	const handleCreate = async () => {
		const { data, error } = await getSupabase()
			.from('posts')
			.insert({ kind: newKind })
			.select('id')
			.single();

		if (error) {
			setHasFailed(true);
			setIsNewOpen(false);

			return;
		}

		router.push(`/dashboard/inhoud/posts/post/?id=${data.id}`);
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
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
			/>

			{hasFailed && (
				<InlineError
					text="De posts zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showPosts();
					}}
				/>
			)}

			{posts && posts.length === 0 && (
				<EmptyState
					amelia="peeking"
					text="Nog geen posts."
				/>
			)}

			{posts && posts.length > 0 && (
				<table className="content-table">
					<thead>
						<tr>
							<th scope="col">Post</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Soort
							</th>
							<th scope="col">Status</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Datum
							</th>
						</tr>
					</thead>
					<tbody>
						{posts.map((post) => (
							<tr key={post.id}>
								<td>
									<span className="content-item-text">
										<Link
											href={`/dashboard/inhoud/posts/post/?id=${post.id}`}
											className="content-row-link is-strong"
										>
											{post.title}
										</Link>
										<span className="content-item-sub is-narrow-only">{`${post.kind} · ${post.date}`}</span>
									</span>
								</td>
								<td className="is-wide-only">{post.kind}</td>
								<td>
									<Tag
										value={post.status.value}
										tone={post.status.tone}
										isPill
									/>
								</td>
								<td className="is-wide-only">{post.date}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}

			<Modal
				open={isNewOpen}
				onOpenChange={setIsNewOpen}
				title="Nieuwe post"
				text="Je schrijft de post zoals hij op de site komt: de foto, de titel, de korte beschrijving en de tekst, in die volgorde. Of hij van DAC is of met een partner, en of die ervoor betaalt, kies je naast de post."
				confirmLabel="Verder"
				onConfirm={handleCreate}
				content={(
					<RadioGroup
						variant="card"
						columns={2}
						ariaLabel="Soort post"
						value={newKind}
						onValueChange={(value) => setNewKind(value as PostKind)}
						options={[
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
				)}
			/>
		</>
	);
};

export default PostsPage;
