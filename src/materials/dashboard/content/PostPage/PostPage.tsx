'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { ContentPerson } from '@/data/content/contentPeople';
import { getMediaUrl } from '@/data/content/media';
import { postQuery, usePostAutosave, usePublishPost } from '@/data/content/posts';
import type { LoadedPost, PostDraft } from '@/data/content/posts';
import { loadThanks } from '@/data/content/thanks';
import { useDashboard } from '@/hooks/useDashboard';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { buildPostPreviewUrl, buildPostSitePath, POSTS_URL } from '@/lib/content/buildContentUrls';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { notify } from '@/lib/notify';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import MediaPicker from '@/materials/dashboard/content/MediaPicker/MediaPicker';
import PostBodyEditor from '@/materials/dashboard/content/PostBodyEditor/PostBodyEditor';
import type { PartnershipDraft } from '@/materials/dashboard/content/PostSettings/PostSettings';
import PostSettings from '@/materials/dashboard/content/PostSettings/PostSettings';
import PreviewScreen from '@/materials/dashboard/content/PreviewScreen/PreviewScreen';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { ArticleFigure } from '@/materials/structures/Article/Article';
import type { Tables, TablesUpdate } from '@/types/database.types';

// The editor of one post, at /dashboard/inhoud/posts/post/?id=…: the post as it will be on the site, with its settings
// beside it. Every change is saved as you type, and "Publiceren" puts the post on the site.

// The longest short description: what fits on a card (the counter "119 / 160").
const INTRO_LIMIT = 160;

// Names joined the Dutch way: "<naam> en <naam>".
const AND_LIST_FORMAT = new Intl.ListFormat('nl', { type: 'conjunction' });

// The header of a post: its title as typed, its step with the time it was saved last, and its kind. Until the post has
// loaded, or when it does not exist, only "Post".
const getPostHeader = (edited: PostDraft | undefined): DashboardPageHeader => {
	if (!edited) {
		return { title: 'Post' };
	}

	const { post, partnership } = edited;
	let kindLabel = 'Nieuws · van DAC';

	if (post.kind === 'thank_you') {
		kindLabel = 'Bedankpost';
	} else if (partnership !== null) {
		kindLabel = 'Nieuws · betaalde samenwerking';
	} else if (post.is_with_partner) {
		kindLabel = 'Nieuws · met een partner';
	}

	let status: TagProps = {
		value: `Concept · opgeslagen ${formatDate(post.updated_at, 'time')}`,
		tone: 'default',
	};

	if (post.status === 'published') {
		status = {
			value: 'Live',
			tone: 'good',
		};
	} else if (post.status === 'ended') {
		status = {
			value: 'Offline',
			tone: 'expired',
		};
	}

	return {
		title: post.title || 'Nieuwe post',
		tag: status,
		facts: [{ text: kindLabel }],
	};
};

// What keeps a post from being published, or nothing: a photo, a title and a short description, and for a paid
// partnership its amount and last day.
const findPublishProblem = ({ post, partnership }: PostDraft): string | undefined => {
	if (!post.photo_path || !post.title.trim() || !post.intro.trim()) {
		return 'Een post heeft een foto, een titel en een korte beschrijving nodig.';
	}

	if (partnership !== null && (partnership.amountCents === 0 || !partnership.liveUntil)) {
		return 'Vul het bedrag en de laatste dag van de samenwerking in.';
	}

	return undefined;
};

// The tag above the title: "Bedankpost", "In samenwerking met <partner>" for a paid partnership, or "Nieuws".
const getPostTagValue = (post: Tables<'posts'>, isPaid: boolean): string => {
	if (post.kind === 'thank_you') {
		return 'Bedankpost';
	}

	if (isPaid) {
		return `In samenwerking met ${post.partner_name || '…'}`;
	}

	return 'Nieuws';
};

// What the publish dialog says: where the post appears, and for a paid partnership until when and where the money is.
const formatPublishText = (post: Tables<'posts'>, partnership: PartnershipDraft | null): string => {
	if (partnership === null) {
		return 'Komt op Nieuws en in het blok Nieuws op Home.';
	}

	const lastDay = partnership.liveUntil ? formatDate(partnership.liveUntil, 'weekdayShortDay') : '…';

	return `Komt op Nieuws en in het blok Nieuws op Home, met “In samenwerking met ${post.partner_name ?? ''}”, tot en met ${lastDay}. De ${formatEuros(partnership.amountCents)} staat bij Geld › Inkomsten.`;
};

// The line beside "Met dank aan": who of the staff is switched off and so not on the site ("<naam> staat uit", "<naam>
// en <naam> staan uit").
const formatThanksNote = (offNames: string[]): string => {
	if (offNames.length === 0) {
		return 'de staff van het evenement; wie uit staat, komt niet op de site';
	}

	return `de staff van het evenement; ${AND_LIST_FORMAT.format(offNames)} ${offNames.length === 1 ? 'staat' : 'staan'} uit`;
};

type PostCoverPhotoProps = {
	// The library path of the post's photo, or null while it has none.
	photoPath: string | null;
	// Whether the photo can be chosen.
	canEdit: boolean;
	// Called by "Kies een foto" or "Andere foto".
	onPick: () => void;
};

// The large photo at the top of the post, or a placeholder until one is chosen, with the button that opens Media.
const PostCoverPhoto = ({
	photoPath,
	canEdit,
	onPick,
}: PostCoverPhotoProps) => {
	return (
		<div className="post-editor-photo">
			{photoPath ? (
				<Media
					src={getMediaUrl(photoPath)}
					alt=""
					ratio="16by10"
				/>
			) : (
				<PhotoPlaceholder
					name="online"
					ratio="16by10"
				/>
			)}
			{canEdit && (
				<Button
					variant="secondary"
					size="small"
					value={photoPath ? 'Andere foto' : 'Kies een foto'}
					icon="image"
					iconPosition="end"
					onClick={onPick}
				/>
			)}
		</div>
	);
};

type PostThanksNamesProps = {
	// The thank-you post as it is in the editor.
	post: Tables<'posts'>;
	// The staff of its event, for their faces.
	staff: ContentPerson[];
	// Whether names can be switched on and off and added.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
};

// "Met dank aan": every name of the staff and every name added by hand as a chip, switched off ones dimmed, and
// "Iemand toevoegen" for a name that is not on the staff.
const PostThanksNames = ({
	post,
	staff,
	canEdit,
	onChange,
}: PostThanksNamesProps) => {
	const [newName, setNewName] = useState('');
	const [isAddingName, setIsAddingName] = useState(false);
	const staffNames = staff.map((person) => person.name);
	const thanksChoices = [...new Set([...staffNames, ...post.thanks_names])];
	const offNames = thanksChoices.filter((name) => !post.thanks_names.includes(name));

	return (
		<div className="post-editor-thanks-part">
			<p className="body is-small post-editor-thanks-label">
				<strong className="post-editor-thanks-emphasis">Met dank aan</strong>
				{` ${formatThanksNote(offNames)}`}
			</p>
			<ul className="post-editor-thanks-names">
				{thanksChoices.map((name) => {
					const isOn = post.thanks_names.includes(name);
					const person = staff.find((member) => member.name === name);

					return (
						<li
							key={name}
							className="post-editor-thanks-name"
						>
							{isOn && (
								<PersonChip
									name={name}
									avatarUrl={person?.avatarUrl}
									onRemove={canEdit
										? () => onChange({ thanks_names: post.thanks_names.filter((thanked) => thanked !== name) })
										: undefined}
								/>
							)}
							{!isOn && (
								<Interactive
									ariaLabel={`${name} weer aanzetten`}
									disabled={!canEdit}
									onClick={() => onChange({ thanks_names: [...post.thanks_names, name] })}
								>
									<PersonChip
										name={name}
										variant="off"
									/>
								</Interactive>
							)}
						</li>
					);
				})}
				{canEdit && !isAddingName && (
					<li>
						<Button
							variant="dashed"
							size="small"
							icon="plus"
							iconPosition="start"
							value="Iemand toevoegen"
							onClick={() => setIsAddingName(true)}
						/>
					</li>
				)}
			</ul>
			{canEdit && isAddingName && (
				<form
					className="post-editor-thanks-add-name"
					onSubmit={(event) => {
						event.preventDefault();

						const name = newName.trim();

						if (name && !post.thanks_names.includes(name)) {
							onChange({ thanks_names: [...post.thanks_names, name] });
						}

						setNewName('');
						setIsAddingName(false);
					}}
				>
					<TextInput
						size="small"
						placeholder="Naam"
						aria-label="Naam van wie je toevoegt"
						maxLength={60}
						autoFocus
						value={newName}
						onChange={(change) => setNewName(change.target.value)}
					/>
					<Button
						type="submit"
						variant="outline"
						size="small"
						value="Toevoegen"
					/>
				</form>
			)}
		</div>
	);
};

type PostThanksSectionProps = {
	// The thank-you post as it is in the editor.
	post: Tables<'posts'>;
	// The name of its event, or "het evenement" while none is chosen.
	eventName: string;
	// The staff of its event, for their faces.
	staff: ContentPerson[];
	// Whether the photos and names can be changed.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
	// Called by "Foto toevoegen".
	onAddPhoto: () => void;
};

// What a thank-you post takes from its event, under its text: the figures, the photos and the staff, each part that is
// switched off as a line that says so.
const PostThanksSection = ({
	post,
	eventName,
	staff,
	canEdit,
	onChange,
	onAddPhoto,
}: PostThanksSectionProps) => {
	const figures = post.figures as ArticleFigure[];

	return (
		<section
			className="post-editor-thanks"
			data-colorset="light"
			aria-label="Van het evenement"
		>
			{post.show_figures && (
				<div className="post-editor-thanks-part">
					<p className="body is-small post-editor-thanks-label">
						<strong className="post-editor-thanks-emphasis">De cijfers</strong>
						{` uit ${eventName} · Na afloop`}
					</p>
					<Columns>
						{figures.map((figure) => (
							<Column
								key={figure.label}
								span={4}
							>
								<p className="post-editor-figure">
									<Title
										value={figure.value}
										size={3}
										element="span"
									/>
									<span className="body is-caption">{figure.label}</span>
								</p>
							</Column>
						))}
					</Columns>
				</div>
			)}

			{!post.show_figures && (
				<p className="body is-small post-editor-thanks-off">
					<Icon name="eye" />
					<strong className="post-editor-thanks-emphasis">De cijfers staan uit</strong>
					<span>· ze komen niet op de post</span>
				</p>
			)}

			{post.show_photos && (
				<div className="post-editor-thanks-part">
					<p className="body is-small post-editor-thanks-label">
						<strong className="post-editor-thanks-emphasis">Foto’s</strong>
						{post.photo_paths.length === 0 ? ' nog geen van dit evenement in Media' : ' uit Media'}
					</p>
					<ul className="post-editor-thanks-photos">
						{post.photo_paths.map((path) => (
							<li
								key={path}
								className="post-editor-thanks-photo"
							>
								<Media
									src={getMediaUrl(path)}
									alt=""
									ratio="4by3"
								/>
							</li>
						))}
						{canEdit && (
							<li>
								<Interactive
									icon="plus"
									value="Foto toevoegen"
									onClick={onAddPhoto}
								/>
							</li>
						)}
					</ul>
				</div>
			)}

			{post.show_thanks && (
				<PostThanksNames
					post={post}
					staff={staff}
					canEdit={canEdit}
					onChange={onChange}
				/>
			)}
		</section>
	);
};

type PostAuthorProps = {
	// Who wrote the post: until it is published, the signed-in member. Defaults to none.
	author?: ContentPerson;
};

// "Geschreven door" under the post, with the face of who wrote it; the site fills it in when the post is published.
const PostAuthor = ({
	author,
}: PostAuthorProps) => {
	return (
		<footer className="post-editor-author">
			<Avatar
				src={author?.avatarUrl}
				size={40}
			/>
			<p className="post-editor-author-text">
				<Title
					text={`Geschreven door ${author?.name ?? ''}`}
					size={4}
					element="span"
				/>
				<span className="body is-small">Redacteur</span>
			</p>
			<span className="body is-small post-editor-author-note">
				<Icon name="lock" />
				Vult de site zelf in
			</span>
		</footer>
	);
};

type PublishPostDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The post's title, in the question and in the card of the post.
	title: string;
	// Where the post appears, and for a paid partnership until when and where the money is.
	text: string;
	// The post's address on the site.
	address: string;
	// Whether the post is being published.
	isPending: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called by "Publiceren".
	onConfirm: () => void;
};

// "<titel> publiceren?": what publishing does, with the post's title and its address on the site.
const PublishPostDialog = ({
	open,
	title,
	text,
	address,
	isPending,
	onClose,
	onConfirm,
}: PublishPostDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`${title} publiceren?`}
			text={text}
			confirmLabel="Publiceren"
			isConfirmDisabled={isPending}
			onConfirm={onConfirm}
			className="post-publish"
		>
			<p className="post-publish-page">
				<Title
					value={title}
					size={4}
					element="span"
				/>
				<span className="body is-small">{address}</span>
			</p>
		</Modal>
	);
};

// The post is written in its order on the site: the photo, the tag, the title, the short description, the text, and
// for a thank-you post the figures, photos and staff of its event. Beside it (in a sheet on a phone) from whom, the
// event or the partner, and a paid partnership. The editors publish posts themselves; "Geschreven door" and the date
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
	const [chosenStaff, setChosenStaff] = useState<ContentPerson[]>();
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

		const problem = findPublishProblem(edited);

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
						iconPosition: 'end',
						// On a phone the round button holds only "Instellingen" and "Publiceren"; "Voorbeeld" is for a
						// computer.
						phonePlace: 'hidden',
						onClick: async () => {
							await flushSave();
							setIsPreviewOpen(true);
						},
					},
					{
						value: 'Instellingen',
						variant: 'outline',
						icon: 'list',
						iconPosition: 'end',
						// A computer shows the settings beside the post; a phone opens them in a sheet.
						isPhoneOnly: true,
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

							<Columns className="post-editor">
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<Card variant="outline">
										<PostCoverPhoto
											photoPath={post.photo_path}
											canEdit={canEdit}
											onPick={() => setPickingPhotoFor('cover')}
										/>

										<div className="post-editor-text">
											<Tag
												value={getPostTagValue(post, isPaid)}
												tone={isPaid ? 'yellow' : 'purple'}
												isPill
											/>
											<textarea
												className="title is-h2 post-editor-field"
												aria-label="Titel"
												placeholder="Titel"
												rows={1}
												maxLength={150}
												value={post.title}
												readOnly={!canEdit}
												onChange={(change) => handleChangePost({ title: change.target.value.replace(/\n/g, ' ') })}
											/>
											<div className="post-editor-intro">
												<textarea
													className="body is-large post-editor-field"
													aria-label="Korte beschrijving"
													placeholder="Een korte beschrijving, op de kaart en onder de titel"
													rows={2}
													maxLength={INTRO_LIMIT}
													value={post.intro}
													readOnly={!canEdit}
													onChange={(change) => handleChangePost({ intro: change.target.value.replace(/\n/g, ' ') })}
												/>
												<span className="body is-caption post-editor-count">{`${post.intro.length} / ${INTRO_LIMIT}`}</span>
											</div>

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
								text={formatPublishText(post, partnership)}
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
