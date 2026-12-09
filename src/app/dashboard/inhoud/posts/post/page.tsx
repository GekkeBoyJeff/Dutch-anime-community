'use client';

// 'use client' makes this page also run in the browser: it loads and saves the post there, with the member's session.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { makeAddressPart } from '@/lib/makeAddressPart';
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
import { notify } from '@/materials/components/Notification/Notification';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { getMediaUrl } from '../../_data/loadMedia';
import { getSiteHost } from '../../_parts/getSiteHost';
import MediaPicker from '../../_parts/MediaPicker';
import PreviewScreen from '../../_parts/PreviewScreen';

import { postQuery } from './_data/loadPost';
import type { LoadedPost } from './_data/loadPost';
import { loadThanks } from './_data/loadThanks';
import type { StaffMember, ThanksFigure } from './_data/loadThanks';
import { usePostAutosave } from './_data/usePostAutosave';
import { usePublishPost } from './_data/usePublishPost';
import type { PostDraft } from './_data/useSavePost';
import PostBodyEditor from './_parts/PostBodyEditor';
import type { PartnershipDraft, PostChange, PostRow } from './_parts/PostSettings';
import PostSettings from './_parts/PostSettings';

import '../../content.scss';
import './post.scss';

// The editor of one post, at /dashboard/inhoud/posts/post/?id=…: the post as it will be on the site, with its settings
// beside it. Every change is saved as you type, and "Publiceren" puts the post on the site.

// The longest short description: what fits on a card (the counter "119 / 160").
const INTRO_LIMIT = 160;

// A long day, "zaterdag 21 november", for the last day of a paid partnership in the publish dialog.
const LONG_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

// The time of day a post was saved last, for "Concept · opgeslagen 14:02".
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// The header of a post: its title as typed, its step with the time it was saved last, and its kind. Until the post has
// loaded, or when it does not exist, only "Post".
const getPostHeader = (edited: PostDraft | undefined) => {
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
		value: `Concept · opgeslagen ${TIME_FORMAT.format(new Date(post.updated_at))}`,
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

// The post is written in its order on the site: the photo, the tag, the title, the short description, the text, and
// for a thank-you post the figures, photos and staff of its event. Beside it (in a sheet on a phone) from whom, the
// event or the partner, and a paid partnership. The editors publish posts themselves; "Geschreven door" and the date
// come from publishing.
const PostEditor = () => {
	const searchParams = useSearchParams();
	const { modules, own } = useDashboard();
	const postId = Number(searchParams.get('id'));
	const canEdit = hasEditAccess(modules, 'content');
	const loadedPost = useQuery(postQuery(postId, own.id));
	const { hasSaveFailed, scheduleSave, flushSave } = usePostAutosave(postId, own.id);
	const publish = usePublishPost();
	// What the member typed, over the loaded post and its partnership: undefined until they change it. Two drafts,
	// because "Van DAC" (PostSettings) changes the post and the partnership in one click through two handlers: with one
	// draft, the second handler would write over the first change.
	const [postDraft, setPostDraft] = useState<PostRow>();
	const [partnershipDraft, setPartnershipDraft] = useState<PartnershipDraft | null>();
	// The staff of an event chosen on this visit, instead of the staff the post was loaded with.
	const [chosenStaff, setChosenStaff] = useState<StaffMember[]>();
	// Which photo Media is open for: the large photo at the top, or one more for the photos of a thank-you post.
	const [pickingPhotoFor, setPickingPhotoFor] = useState<'cover' | 'thanks'>();
	const [isPreviewOpen, setIsPreviewOpen] = useState(false);
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [newName, setNewName] = useState('');
	const [isAddingName, setIsAddingName] = useState(false);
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
	const handleChangePost = (change: PostChange) => {
		if (!edited) {
			return;
		}

		const nextPost = {
			...edited.post,
			...change,
		} as PostRow;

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

		const { post, partnership } = edited;

		if (!post.photo_path || !post.title.trim() || !post.intro.trim()) {
			notify({
				title: 'Een post heeft een foto, een titel en een korte beschrijving nodig.',
				type: 'error',
			});

			return;
		}

		if (partnership !== null && (partnership.amountCents === 0 || !partnership.liveUntil)) {
			notify({
				title: 'Vul het bedrag en de laatste dag van de samenwerking in.',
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
		});
	};

	return (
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
				const staff = chosenStaff ?? loaded.staff;
				const isThankYou = post.kind === 'thank_you';
				const isPaid = partnership !== null;
				const slug = post.slug ?? makeAddressPart(post.title);
				const figures = post.figures as ThanksFigure[];
				const eventName = loaded.events.find((event) => event.id === post.event_id)?.name ?? 'het evenement';
				const thanksChoices = [...new Set([...staff.map((person) => person.name), ...post.thanks_names])];
				const offNames = thanksChoices.filter((name) => !post.thanks_names.includes(name));
				// "Robin staat uit" or "Robin en Sam staan uit": who of the staff is switched off and so not on the site.
				let thanksNote = 'de staff van het evenement; wie uit staat, komt niet op de site';

				if (offNames.length > 0) {
					const names = new Intl.ListFormat('nl', { type: 'conjunction' }).format(offNames);

					thanksNote = `de staff van het evenement; ${names} ${offNames.length === 1 ? 'staat' : 'staan'} uit`;
				}

				let tagValue = 'Nieuws';

				if (isThankYou) {
					tagValue = 'Bedankpost';
				} else if (isPaid) {
					tagValue = `In samenwerking met ${post.partner_name || '…'}`;
				}

				// What the publish dialog says: where the post appears, and for a paid partnership until when and where the
				// money is.
				let publishText = 'Komt op Nieuws en in het blok Nieuws op Home.';

				if (isPaid) {
					const lastDay = partnership.liveUntil ? LONG_DAY_FORMAT.format(new Date(partnership.liveUntil)) : '…';

					publishText = `Komt op Nieuws en in het blok Nieuws op Home, met “In samenwerking met ${post.partner_name ?? ''}”, tot en met ${lastDay}. De € ${(partnership.amountCents / 100).toLocaleString('nl-NL')} staat bij Geld › Inkomsten.`;
				}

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
									<div className="post-editor-photo">
										{post.photo_path ? (
											<Media
												src={getMediaUrl(post.photo_path)}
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
												value={post.photo_path ? 'Andere foto' : 'Kies een foto'}
												icon="image"
												iconPosition="end"
												onClick={() => setPickingPhotoFor('cover')}
											/>
										)}
									</div>

									<div className="post-editor-text">
										<Tag
											value={tagValue}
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

										{isThankYou && (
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
																		onClick={() => setPickingPhotoFor('thanks')}
																	/>
																</li>
															)}
														</ul>
													</div>
												)}

												{post.show_thanks && (
													<div className="post-editor-thanks-part">
														<p className="body is-small post-editor-thanks-label">
															<strong className="post-editor-thanks-emphasis">Met dank aan</strong>
															{` ${thanksNote}`}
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
																					? () => handleChangePost({ thanks_names: post.thanks_names.filter((thanked) => thanked !== name) })
																					: undefined}
																			/>
																		)}
																		{!isOn && (
																			<Interactive
																				ariaLabel={`${name} weer aanzetten`}
																				disabled={!canEdit}
																				onClick={() => handleChangePost({ thanks_names: [...post.thanks_names, name] })}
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
																		handleChangePost({ thanks_names: [...post.thanks_names, name] });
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
												)}
											</section>
										)}

										<footer className="post-editor-author">
											<Avatar
												src={loaded.author?.avatarUrl}
												size={40}
											/>
											<p className="post-editor-author-text">
												<Title
													text={`Geschreven door ${loaded.author?.name ?? ''}`}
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
									</div>
								</Card>
							</Column>
							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
								className="post-editor-side"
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
							onOpenChange={setIsSettingsOpen}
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
							onOpenChange={(open) => setPickingPhotoFor(open ? pickingPhotoFor : undefined)}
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
								src={`/voorbeeld/?post=${post.id}`}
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

						<Modal
							open={isPublishOpen}
							onOpenChange={setIsPublishOpen}
							title={`${post.title} publiceren?`}
							text={publishText}
							confirmLabel="Publiceren"
							isConfirmDisabled={publish.isPending}
							onConfirm={() => handlePublish(slug)}
							className="post-publish"
						>
							<p className="post-publish-page">
								<Title
									value={post.title}
									size={4}
									element="span"
								/>
								<span className="body is-small">{`${getSiteHost()}/nieuws/${slug}`}</span>
							</p>
						</Modal>
					</>
				);
			}}
		</DashboardPage>
	);
};

// useSearchParams needs a <Suspense> boundary in a static export: the page is built without an address, and reads ?id=
// only in the browser.
const PostPage = () => {
	return (
		<div className="post">
			<Suspense>
				<PostEditor />
			</Suspense>
		</div>
	);
};

export default PostPage;
