'use client';

// 'use client' makes this page also run in the browser: it loads and saves the post there, with the member's session.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import type { ContentPerson } from '@/lib/loadContent';
import { makeAddressPart, formatTime, loadContentPeople, loadContentViewer, getMediaUrl, getSiteHost } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import TextInput from '@/materials/forms/TextInput/TextInput';

import MediaPicker from '../../_parts/MediaPicker';
import PreviewScreen from '../../_parts/PreviewScreen';

import { usePostAutosave } from './_data/usePostAutosave';
import PostBodyEditor from './_parts/PostBodyEditor';
import type { EventOption, PartnershipDraft, PostChange, PostRow } from './_parts/PostSettings';
import PostSettings from './_parts/PostSettings';

import '../../content.scss';
import './post.scss';

// The editor of one post, at /dashboard/inhoud/posts/post/?id=…: the post as it will be on the site, with its settings
// beside it. Every change is saved as you type, and "Publiceren" puts the post on the site.

// One figure of a thank-you post: "412" and "kaarten gescand".
type Figure = {
	value: string;
	label: string;
};

// Someone of an event's staff, as a chip under "Met dank aan": the first name and their Discord photo.
type StaffMember = {
	name: string;
	avatarUrl: string;
};

// Everything the editor starts with.
type LoadedPost = {
	post: PostRow;
	partnership: PartnershipDraft | null;
	events: EventOption[];
	author?: ContentPerson;
	// The staff of a thank-you post's event, so a name that is switched off still shows.
	staff: StaffMember[];
};

type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; loaded: LoadedPost };

// The longest short description: what fits on a card (the counter "119 / 160").
const INTRO_LIMIT = 160;

// A short day, "21 nov", for an event's days.
const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});
// A long day, "zaterdag 21 november", for the last day of a paid partnership in the publish dialog.
const LONG_DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});

// An event as a choice: its name and its days ("Dutch Comic Con winter · 21 en 22 nov").
const formatEventLabel = (event: { name: string; starts_at: string; ends_at: string | null }): string => {
	const start = new Date(event.starts_at);
	const end = event.ends_at ? new Date(event.ends_at) : start;
	const startDay = DAY_FORMAT.format(start).replace('.', '');

	if (start.toDateString() === end.toDateString()) {
		return `${event.name} · ${startDay}`;
	}

	return `${event.name} · ${start.getDate()} en ${DAY_FORMAT.format(end).replace('.', '')}`;
};

// Loads the first names and photos of an event's staff, through the RPC con_staff, because only "Leden" may read the
// members table.
const loadStaff = async (eventId: number): Promise<StaffMember[]> => {
	const { data, error } = await getSupabase().rpc('con_staff', { target_event: eventId });

	if (error) {
		return [];
	}

	return data.map((person) => ({
		name: person.name.split(' ')[0] ?? person.name,
		avatarUrl: person.avatar_url,
	}));
};

// Loads the post, its partnership, the events to choose from, who wrote it, and a thank-you post's staff.
const loadPost = async (postId: number): Promise<LoadedPost | undefined> => {
	const supabase = getSupabase();
	const [postResult, partnershipResult, eventsResult, viewer] = await Promise.all([
		supabase.from('posts').select('*').eq('id', postId).maybeSingle(),
		supabase.from('post_partnerships').select('amount_cents, live_until').eq('post_id', postId).maybeSingle(),
		supabase.from('events').select('id, name, starts_at, ends_at').order('starts_at', { ascending: false }),
		loadContentViewer(),
	]);

	for (const result of [postResult, partnershipResult, eventsResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	const post = postResult.data;

	if (!post) {
		return undefined;
	}

	const authorId = post.published_by ?? viewer.memberId;
	const people = await loadContentPeople([authorId]);

	return {
		post,
		partnership: partnershipResult.data
			? {
				amountCents: partnershipResult.data.amount_cents,
				liveUntil: partnershipResult.data.live_until,
			}
			: null,
		events: (eventsResult.data ?? []).map((event) => ({
			id: event.id,
			label: formatEventLabel(event),
		})),
		author: people.get(authorId),
		staff: post.kind === 'thank_you' && post.event_id !== null ? await loadStaff(post.event_id) : [],
	};
};

// What a thank-you post takes from its event: the figures (cards scanned, first visits, staff), three photos from Media
// and the staff's first names. They are copied into the post, because the site may not read scans or the library.
const loadThanks = async (eventId: number): Promise<{ change: PostChange; staff: StaffMember[] }> => {
	const supabase = getSupabase();
	const [scansResult, mediaResult, staff] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', eventId),
		supabase.from('media').select('path').eq('event_id', eventId).order('created_at', { ascending: false }).limit(3),
		loadStaff(eventId),
	]);
	const staffNames = staff.map((person) => person.name);
	const scans = scansResult.data ?? [];
	const figures: Figure[] = [
		{
			value: String(scans.length),
			label: 'kaarten gescand',
		},
		{
			value: String(scans.filter((scan) => scan.is_first_visit).length),
			label: 'voor het eerst bij de stand',
		},
		{
			value: String(staffNames.length),
			label: 'van de staff',
		},
	];

	return {
		change: {
			event_id: eventId,
			figures,
			photo_paths: (mediaResult.data ?? []).map((media) => media.path),
			thanks_names: staffNames,
		},
		staff,
	};
};

// The post is written in its order on the site: the photo, the tag, the title, the short description, the text, and
// for a thank-you post the figures, photos and staff of its event. Beside it (in a sheet on a phone) from whom, the
// event or the partner, and a paid partnership. The editors publish posts themselves; "Geschreven door" and the date
// come from publishing.
const PostEditor = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const router = useRouter();
	const { modules, ownModule } = useDashboard();
	const postId = Number(searchParams.get('id'));
	const canEdit = hasEditAccess(modules, '/dashboard/inhoud/');
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [post, setPost] = useState<PostRow>();
	const [partnership, setPartnership] = useState<PartnershipDraft | null>(null);
	const [staff, setStaff] = useState<StaffMember[]>([]);
	const { hasSaveFailed, scheduleSave, flushSave } = usePostAutosave(setPost);
	// Which photo Media is open for: the large photo at the top, or one more for the photos of a thank-you post.
	const [pickingPhotoFor, setPickingPhotoFor] = useState<'cover' | 'thanks'>();
	const [isPreviewOpen, setIsPreviewOpen] = useState(false);
	const [isPublishOpen, setIsPublishOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [newName, setNewName] = useState('');
	const [isAddingName, setIsAddingName] = useState(false);

	const showPost = useCallback(() => {
		loadPost(postId)
			.then((loaded) => {
				if (!loaded) {
					setState({ status: 'missing' });

					return;
				}

				setPost(loaded.post);
				setPartnership(loaded.partnership);
				setStaff(loaded.staff);
				setState({
					status: 'ready',
					loaded,
				});
			})
			.catch(() => setState({ status: 'failed' }));
	}, [postId]);

	useEffect(() => {
		showPost();
	}, [showPost]);

	const handleChangePost = (change: PostChange) => {
		if (!post) {
			return;
		}

		const next = {
			...post,
			...change,
		} as PostRow;

		setPost(next);
		scheduleSave(next, partnership);
	};

	const handleChangePartnership = (next: PartnershipDraft | null) => {
		setPartnership(next);

		if (post) {
			scheduleSave(post, next);
		}
	};

	const handleChooseEvent = async (eventId: number | null) => {
		if (!post || post.kind === 'news' || eventId === null) {
			handleChangePost({ event_id: eventId });

			return;
		}

		const thanks = await loadThanks(eventId);
		const firstPhoto = thanks.change.photo_paths?.[0];

		setStaff(thanks.staff);
		// A thank-you post without a photo yet starts with the first photo of its event.
		handleChangePost(post.photo_path || !firstPhoto
			? thanks.change
			: {
				...thanks.change,
				photo_path: firstPhoto,
			});
	};

	if (state.status === 'loading' || (state.status === 'ready' && !post)) {
		return null;
	}

	if (state.status !== 'ready' || !post) {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={pathname}
					title="Post"
				/>
				{state.status === 'failed' && (
					<InlineError
						text="De post is niet geladen."
						onRetry={showPost}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						text="Deze post bestaat niet (meer)."
					/>
				)}
			</>
		);
	}

	const { loaded } = state;
	const isThankYou = post.kind === 'thank_you';
	const isPaid = partnership !== null;
	const slug = post.slug ?? makeAddressPart(post.title);
	const figures = post.figures as Figure[];
	const eventName = loaded.events.find((event) => event.id === post.event_id)?.label.split(' · ')[0] ?? 'het evenement';
	const thanksChoices = [...new Set([...staff.map((person) => person.name), ...post.thanks_names])];
	const offNames = thanksChoices.filter((name) => !post.thanks_names.includes(name));
	// "Robin staat uit" or "Robin en Sam staan uit": who of the staff is switched off and so not on the site.
	let thanksNote = 'de staff van het evenement; wie uit staat, komt niet op de site';

	if (offNames.length > 0) {
		const names = new Intl.ListFormat('nl', { type: 'conjunction' }).format(offNames);

		thanksNote = `de staff van het evenement; ${names} ${offNames.length === 1 ? 'staat' : 'staan'} uit`;
	}

	let kindLabel = 'Nieuws · van DAC';

	if (isThankYou) {
		kindLabel = 'Bedankpost';
	} else if (isPaid) {
		kindLabel = 'Nieuws · betaalde samenwerking';
	} else if (post.is_with_partner) {
		kindLabel = 'Nieuws · met een partner';
	}

	let status: { value: string; tone: TagTone } = {
		value: `Concept · opgeslagen ${formatTime(post.updated_at)}`,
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

	let tagValue = 'Nieuws';

	if (isThankYou) {
		tagValue = 'Bedankpost';
	} else if (isPaid) {
		tagValue = `In samenwerking met ${post.partner_name || '…'}`;
	}

	// What the publish dialog says: where the post appears, and for a paid partnership until when and where the money is.
	let publishText = 'Komt op Nieuws en in het blok Nieuws op Home.';

	if (isPaid) {
		const lastDay = partnership.liveUntil ? LONG_DAY_FORMAT.format(new Date(partnership.liveUntil)) : '…';

		publishText = `Komt op Nieuws en in het blok Nieuws op Home, met “In samenwerking met ${post.partner_name ?? ''}”, tot en met ${lastDay}. De € ${(partnership.amountCents / 100).toLocaleString('nl-NL')} staat bij Geld › Inkomsten.`;
	}

	const openPublish = async () => {
		await flushSave();

		if (!post.photo_path || !post.title.trim() || !post.intro.trim()) {
			notify({
				title: 'Een post heeft een foto, een titel en een korte beschrijving nodig.',
				type: 'error',
			});

			return;
		}

		if (isPaid && (partnership.amountCents === 0 || !partnership.liveUntil)) {
			notify({
				title: 'Vul het bedrag en de laatste dag van de samenwerking in.',
				type: 'error',
			});

			return;
		}

		setIsPreviewOpen(false);
		setIsPublishOpen(true);
	};

	const handlePublish = async () => {
		await flushSave();

		const { error } = await getSupabase().rpc('publish_post', {
			target_post: post.id,
			new_slug: slug,
		});

		setIsPublishOpen(false);

		if (error) {
			notify({
				title: error.code === '23505' ? 'Dit adres bestaat al. Pas de titel aan.' : 'De post is niet gepubliceerd. Probeer het nog eens.',
				type: 'error',
			});

			return;
		}

		notify({ title: 'Gepubliceerd. Hij staat op Nieuws en op Home.' });
		router.push('/dashboard/inhoud/posts/');
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title={post.title || 'Nieuwe post'}
				tag={status}
				facts={[{ text: kindLabel }]}
				actions={[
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
			/>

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
				onConfirm={handlePublish}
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
