'use client';

// PostPage is the editor of one post, at /dashboard/inhoud/posts/post/?id=…: the post as it will be on the site, with
// its settings beside it. Every change is saved as you type, and "Publiceren" puts the post on the site.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { Person } from '@/data/loadPeople';
import { useDashboard } from '@/hooks/useDashboard';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { formatList } from '@/lib/formatList';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { notify } from '@/lib/notify';
import { buildPostPreviewUrl, buildPostSitePath, POSTS_URL } from '@/lib/urls/buildContentUrls';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import Chip from '@/materials/components/Chip/Chip';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { ArticleFigure } from '@/modules/content/components/Article/Article';
import MediaPicker from '@/modules/content/components/MediaPicker/MediaPicker';
import PostBodyEditor from '@/modules/content/components/PostBodyEditor/PostBodyEditor';
import PostSettings from '@/modules/content/components/PostSettings/PostSettings';
import type { PartnershipDraft } from '@/modules/content/components/PostSettings/PostSettings';
import PreviewScreen from '@/modules/content/components/PreviewScreen/PreviewScreen';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import type { LoadedPost, PostDraft } from '@/modules/content/data/posts';
import { postQuery, usePostAutosave, usePublishPost } from '@/modules/content/data/posts';
import { loadThanks } from '@/modules/content/data/thanks';
import { findPostPublishProblem } from '@/modules/content/lib/findPostPublishProblem';
import { formatPostPublishText } from '@/modules/content/lib/formatPostPublishText';
import { formatPostStepLine } from '@/modules/content/lib/formatPostStepLine';
import { getPostStep } from '@/modules/content/lib/getPostStep';
import type { Tables, TablesUpdate } from '@/types/database.types';

import PostAuthor from './PostAuthor';
import PostCoverHead from './PostCoverHead';
import PostMeta from './PostMeta';
import PostThanksSection from './PostThanksSection';
import PublishPostDialog from './PublishPostDialog';

// The header of a post: its title as typed. Where it stands is the first card beside it (PostSettings). Until the post
// has loaded, or when it does not exist, only "Post".
const getPostHeader = (edited: PostDraft | undefined): DashboardPageHeader => ({
	title: edited?.post.title || (edited ? 'Nieuwe post' : 'Post'),
});

// The post is written as it looks on the site: the photo with the title and the short description on it, under it the
// kind and the facts, the text, and for a thank-you post the figures, photos and staff of its event. Beside it (in a sheet below the desktop width) from
// whom, the event or the partner, and a paid partnership. The editors publish posts themselves; "Geschreven door" and the date
// come from publishing.
const PostPage = () => {
	const searchParams = useSearchParams();
	const { modules, own } = useDashboard();
	const postId = Number(searchParams.get('id'));
	const canEdit = hasEditAccess(modules, 'content');
	const loadedPost = useQuery(postQuery(postId, own.id));
	const { hasSaveFailed, scheduleSave, flushSave } = usePostAutosave(postId, own.id);
	const router = useRouter();
	const publish = usePublishPost();
	// What the member typed, over the loaded post and its partnership: undefined until they change it. Two drafts,
	// because "Van DAC" (PostSettings) changes the post and the partnership in one click through two handlers: with one
	// draft, the second handler would write over the first change.
	const [postDraft, setPostDraft] = useState<Tables<'posts'>>();
	const [partnershipDraft, setPartnershipDraft] = useState<PartnershipDraft | null>();
	// The staff of an event chosen on this visit, instead of the staff the post was loaded with.
	const [chosenStaff, setChosenStaff] = useState<Person[]>();
	// Which photo Media is open for: the large photo at the top, or one more for the photos of a thank-you post.
	const [pickingPhotoFor, setPickingPhotoFor] = useState<'cover' | 'thanks'>();
	const [isPreviewOpen, setIsPreviewOpen] = useState(false);
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const start = loadedPost.data ?? undefined;

	// The post as it is on screen: what the member typed, over the loaded post. The time it was saved last always comes
	// from the loaded post, because every save puts it there.
	const getEditedPost = (loaded: LoadedPost): PostDraft => ({
		post: postDraft
			? {
				...postDraft,
				updated_at: loaded.post.updated_at,
			}
			: loaded.post,
		partnership: partnershipDraft === undefined ? loaded.partnership : partnershipDraft,
	});

	const edited = start && getEditedPost(start);

	// Every change goes into the draft, over the post as it is on screen, and is saved once the typing stops.
	const handleChangePost = (change: TablesUpdate<'posts'>) => {
		if (!edited) {
			return;
		}

		const nextPost = {
			...edited.post,
			...change,
		} as Tables<'posts'>;

		setPostDraft(nextPost);
		scheduleSave({
			post: nextPost,
			partnership: edited.partnership,
		});
	};

	const handleChangePartnership = (partnership: PartnershipDraft | null) => {
		if (!edited) {
			return;
		}

		setPartnershipDraft(partnership);
		scheduleSave({
			post: edited.post,
			partnership,
		});
	};

	// A thank-you post takes its figures, photos and staff from the event that is chosen; they load once, for this
	// choice.
	const handleChooseEvent = async (eventId: number | null) => {
		if (!edited || edited.post.kind === 'news' || eventId === null) {
			handleChangePost({ event_id: eventId });

			return;
		}

		const thanks = await loadThanks(eventId).catch(() => undefined);

		if (!thanks) {
			notify({
				title: 'De cijfers en foto’s van dit evenement zijn niet geladen. Kies het nog eens.',
				type: 'error',
			});

			return;
		}

		const firstPhoto = thanks.change.photo_paths?.[0];

		setChosenStaff(thanks.staff);
		// A thank-you post without a photo yet starts with the first photo of its event.
		handleChangePost(edited.post.photo_path || !firstPhoto
			? thanks.change
			: {
				...thanks.change,
				photo_path: firstPhoto,
			});
	};

	const openPublish = async () => {
		await flushSave();

		if (!edited) {
			return;
		}

		const problem = findPostPublishProblem(edited);

		if (problem) {
			notify({
				title: problem,
				type: 'error',
			});

			return;
		}

		setIsPreviewOpen(false);
		setIsPublishOpen(true);
	};

	// Publishing reads the post as it is saved, so what still waits is saved first.
	const handlePublish = async (slug: string) => {
		await flushSave();
		publish.mutate({
			postId,
			slug,
		}, {
			onSuccess: () => router.push(POSTS_URL),
		});
	};

	return (
		<div className="post">
			<DashboardPage
				{...getPostHeader(edited)}
				actions={start && [
					{
						value: 'Voorbeeld',
						variant: 'outline',
						icon: 'eye',
						onClick: async () => {
							await flushSave();
							setIsPreviewOpen(true);
						},
					},
					{
						value: 'Instellingen',
						variant: 'outline',
						icon: 'list',
						// A computer shows the settings beside the post; below the desktop width they open in a sheet.
						isMobileOnly: true,
						onClick: () => setIsSettingsOpen(true),
					},
					{
						value: 'Publiceren',
						icon: 'globe',
						onClick: openPublish,
					},
				]}
				query={loadedPost}
				failedText="De post is niet geladen."
				missing={{ text: 'Deze post bestaat niet (meer).' }}
			>
				{(loaded) => {
					const { post, partnership } = getEditedPost(loaded);
					const isPaid = partnership !== null;
					const slug = post.slug ?? makeAddressPart(post.title);
					const eventName = loaded.events.find((event) => event.id === post.event_id)?.name ?? 'het evenement';

					return (
						<>
							{hasSaveFailed && <InlineError text="Je laatste wijziging is niet opgeslagen. Probeer het nog eens." />}

							<p className="post-step">
								<Tag
									{...getPostStep(post)}
									value={formatPostStepLine(post)}
								/>
							</p>

							<Columns className="post-editor">
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<Card variant="outline">
										<PostCoverHead
											photoPath={post.photo_path}
											title={post.title}
											intro={post.intro}
											canEdit={canEdit}
											onPick={() => setPickingPhotoFor('cover')}
											onTitleChange={(title) => handleChangePost({ title })}
											onIntroChange={(intro) => handleChangePost({ intro })}
										/>

										<div className="post-editor-text">
											<PostMeta
												post={post}
												events={loaded.events}
												paidBy={isPaid ? post.partner_name ?? '' : null}
											/>

											<PostBodyEditor
												value={post.body}
												isEditable={canEdit}
												onChange={(body) => handleChangePost({ body })}
											/>

											{post.kind === 'thank_you' && (
												<PostThanksSection
													post={post}
													eventName={eventName}
													staff={chosenStaff ?? loaded.staff}
													canEdit={canEdit}
													onChange={handleChangePost}
													onAddPhoto={() => setPickingPhotoFor('thanks')}
												/>
											)}

											<PostAuthor author={loaded.author} />
										</div>
									</Card>
								</Column>
								<Column
									span={{
										default: 12,
										desktop: 4,
									}}
									className="is-hidden"
								>
									<PostSettings
										post={post}
										partnership={partnership}
										events={loaded.events}
										canEdit={canEdit}
										onChange={handleChangePost}
										onPartnershipChange={handleChangePartnership}
										onChooseEvent={handleChooseEvent}
									/>
								</Column>
							</Columns>

							<Modal
								isDrawer
								open={isSettingsOpen}
								onClose={() => setIsSettingsOpen(false)}
								title="Instellingen"
								confirmLabel="Klaar"
								onConfirm={() => setIsSettingsOpen(false)}
							>
								<PostSettings
									post={post}
									partnership={partnership}
									events={loaded.events}
									canEdit={canEdit}
									onChange={handleChangePost}
									onPartnershipChange={handleChangePartnership}
									onChooseEvent={handleChooseEvent}
								/>
							</Modal>

							<MediaPicker
								open={pickingPhotoFor !== undefined}
								onClose={() => setPickingPhotoFor(undefined)}
								eventId={post.event_id ?? undefined}
								onPick={(media) => {
									if (pickingPhotoFor === 'cover') {
										handleChangePost({ photo_path: media.path });

										return;
									}

									if (!post.photo_paths.includes(media.path)) {
										handleChangePost({ photo_paths: [...post.photo_paths, media.path] });
									}
								}}
							/>

							{isPreviewOpen && (
								<PreviewScreen
									src={buildPostPreviewUrl(post.id)}
									title={post.title || 'Nieuwe post'}
									action={canEdit
										? {
											value: 'Publiceren',
											variant: 'secondary',
											onClick: openPublish,
										}
										: undefined}
									onClose={() => setIsPreviewOpen(false)}
								/>
							)}

							<PublishPostDialog
								open={isPublishOpen}
								title={post.title}
								text={formatPostPublishText(post, partnership)}
								address={`${getSiteHost()}${buildPostSitePath(slug)}`}
								isPending={publish.isPending}
								onClose={() => setIsPublishOpen(false)}
								onConfirm={() => handlePublish(slug)}
							/>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default PostPage;
