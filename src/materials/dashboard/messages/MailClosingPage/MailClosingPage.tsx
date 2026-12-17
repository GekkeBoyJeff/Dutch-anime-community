'use client';

// MailClosingPage is "Berichten › Afsluiting", at /dashboard/berichten/afsluiting/: the closing under every answer from
// Berichten. "Voor iedereen" is DAC's closing, which only the web developers change; under "Alleen jij" a member
// chooses DAC's or writes their own. The settings stand in a narrow column without cards; beside them, on a cream
// panel, the mail as Lisa gets it: the name filled in, and under the closing the picture with DAC's leaves and name on
// yellow, which is always there and cannot be changed. On a phone it is one flat page: tabs, sections under grey
// capitals, and at the end only the end of the mail. Leaving the page with changes that are not saved asks first.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { closingsQuery, useSaveMailClosings } from '@/data/messages/closings';
import type { LoadedMailClosings, OwnClosingMember } from '@/data/messages/closings';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { getFirstName } from '@/lib/members/getFirstName';
import { CLOSING_NAME, fillClosing, summarizeClosing } from '@/lib/messages/fillClosing';
import { FORMS_MAILBOX_ADDRESS } from '@/lib/messages/formsMailbox';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';
import type { RichTextToken } from '@/materials/forms/RichTextField/RichTextField';
import Select from '@/materials/forms/Select/Select';
import type { SelectProps } from '@/materials/forms/Select/Select';

// Which closing the page shows: DAC's, for everyone, or the member's own.
type MailClosingScope = 'everyone' | 'own';

// What the member changed on the page, over the loaded closings.
type MailClosingDraft = {
	// DAC's closing, with {name}.
	everyone: string;
	// Their own closing, with {name}; DAC's text to start from while they never wrote one.
	ownBody: string;
	// Whether their answers get their own closing ("Mijn eigen") or DAC's ("Die van DAC").
	isOwnUsed: boolean;
};

// A member whose name the preview can fill in ("Bekijk als"), with their face.
type MailClosingPreviewMember = {
	id: number;
	name: string;
	avatarUrl?: string;
};

// The choice in the preview of whose name fills in DAC's closing ("Bekijk als"): the Select's choice, and the face of
// who is chosen.
type MailClosingViewAs = Pick<SelectProps, 'value' | 'items' | 'onValueChange'> & {
	avatar: AvatarProps;
};

// The small heading over a section: as on a form from the tablet up, in grey capitals on the flat page of a phone.
const getSectionTitleSize = (isPhone: boolean) => (isPhone ? 'caption-caps' : 'caption');

// The chip "Naam" in a closing, which puts in the name of who answers.
const CLOSING_TOKENS: RichTextToken[] = [
	{
		value: 'Naam',
		text: CLOSING_NAME,
	},
];

// The closings as the page shows them before anything changed: the member's own starts from DAC's text while they
// never wrote one.
const toMailClosingDraft = (loaded: LoadedMailClosings): MailClosingDraft => ({
	everyone: loaded.everyone,
	ownBody: loaded.own?.body ?? loaded.everyone,
	isOwnUsed: loaded.own?.is_used ?? false,
});

// The members whose name can fill in DAC's closing in the preview ("Bekijk als"), the member first when they are not
// one of them.
const findPreviewMembers = (loaded: LoadedMailClosings, ownMember: MailClosingPreviewMember): MailClosingPreviewMember[] => {
	const members = loaded.previewMembers.map((member) => ({
		id: member.id,
		name: member.name,
		avatarUrl: member.avatar_url || undefined,
	}));

	if (members.some((member) => member.id === ownMember.id)) {
		return members;
	}

	return [ownMember, ...members];
};

// The line at the bottom of "Voor iedereen" for a web developer: how many members' answers get their own closing, the
// number in bold.
const describeOwnClosingCount = (count: number) => {
	if (count === 0) {
		return {
			count: 'Niemand',
			rest: 'heeft bij Alleen jij een eigen afsluiting.',
		};
	}

	if (count === 1) {
		return {
			count: '1 persoon',
			rest: 'heeft bij Alleen jij een eigen afsluiting.',
		};
	}

	return {
		count: `${count} mensen`,
		rest: 'hebben bij Alleen jij een eigen afsluiting.',
	};
};

// The picture with DAC's leaves and name on yellow that mail-sync puts under every closing, at its size in the mail or
// smaller where the space is narrower. Media has no ratio of this picture's shape, 349 by 80: the stylesheet gives it
// that shape, and fit shows all of it.
const MAIL_BANNER: MediaProps = {
	variant: 'plain',
	src: '/media/mail-banner.png',
	alt: 'Dutch Anime Community',
	size: 349,
	ratio: '3by1',
	mode: 'fit',
};

// The banner under a closing in its field, which nobody can change or take out, and a line that says so.
const MAIL_CLOSING_BANNER: MediaProps = {
	...MAIL_BANNER,
	caption: 'Staat altijd onder elke afsluiting en kan niet weg',
};

type OwnClosingCountProps = {
	// The members whose answers get their own closing.
	members: OwnClosingMember[];
};

// For a web developer, at the bottom of "Voor iedereen": the faces of the members who use their own closing, and how
// many they are.
const OwnClosingCount = ({ members }: OwnClosingCountProps) => {
	const { count, rest } = describeOwnClosingCount(members.length);

	return (
		<div className="mail-closing-count">
			{members.length > 0 && (
				<span
					className="mail-closing-count-faces"
					aria-hidden="true"
				>
					{members.slice(0, 3).map((member) => (
						<Avatar
							key={member.id}
							src={member.avatar_url || undefined}
							name={member.name}
							size={24}
						/>
					))}
				</span>
			)}
			<p className="body is-small mail-closing-count-text">
				<strong>{count}</strong>
				{` ${rest}`}
			</p>
		</div>
	);
};

type EveryoneClosingNoteProps = {
	// The signed-in member's name, which fills in DAC's closing for them.
	name: string;
};

// Beside DAC's closing for whoever may not change it: who may, and the name it gets for them.
const EveryoneClosingNote = ({ name }: EveryoneClosingNoteProps) => (
	<p className="body is-small mail-closing-note">
		<Icon name="lock" />
		<span>
			Alleen web-developers passen deze aan. Naam wordt bij jou
			{' '}
			<strong>{name}</strong>
			.
		</span>
	</p>
);

type EveryoneClosingProps = {
	// DAC's closing as it stands on the page, with {name}.
	closing: string;
	// The signed-in member's name, which fills in the closing for whoever may not change it.
	name: string;
	// Whether the member may change it: only a web developer.
	canChange: boolean;
	// Whether the page is the flat page of a phone, where the note stands above a read-only closing, which shows the
	// member's name instead of the chip.
	isPhone: boolean;
	// Called with the closing as it is typed.
	onChange: (closing: string) => void;
};

// "Voor iedereen": DAC's closing, written by a web developer and read by everyone else, and where the name comes from.
const EveryoneClosing = ({
	closing,
	name,
	canChange,
	isPhone,
	onChange,
}: EveryoneClosingProps) => (
	<>
		<section className="mail-closing-section">
			<Title
				text="De afsluiting voor iedereen"
				size={getSectionTitleSize(isPhone)}
				element="h2"
			/>
			{!canChange && isPhone && <EveryoneClosingNote name={name} />}
			<RichTextField
				value={!canChange && isPhone ? fillClosing(closing, name) : closing}
				ariaLabel="De afsluiting voor iedereen"
				tokens={CLOSING_TOKENS}
				isReadOnly={!canChange}
				media={MAIL_CLOSING_BANNER}
				onValueChange={onChange}
			/>
			{!canChange && !isPhone && <EveryoneClosingNote name={name} />}
		</section>
		<section className="mail-closing-section">
			<Title
				text="Naam wordt"
				size={getSectionTitleSize(isPhone)}
				element="h2"
			/>
			<ol className="mail-closing-name-steps">
				<li className="body is-small mail-closing-name-step">
					<strong className="mail-closing-name-term">Weergavenaam</strong>
					<span className="mail-closing-name-source">uit Jij › Gegevens</span>
				</li>
				<li className="body is-small mail-closing-name-step">
					<strong className="mail-closing-name-term">Discord-naam</strong>
					<span className="mail-closing-name-source">als er geen weergavenaam is</span>
				</li>
			</ol>
		</section>
	</>
);

type OwnClosingProps = {
	// DAC's closing with the member's name, in short, beside "Die van DAC".
	everyoneSummary: string;
	// Their own closing as it stands on the page, with {name}.
	ownBody: string;
	// Whether their answers get their own closing.
	isOwnUsed: boolean;
	// Whether they saved a closing of their own before, which stays when they choose DAC's.
	hasStoredOwn: boolean;
	// Whether the page is the flat page of a phone, with its shorter texts.
	isPhone: boolean;
	// Called with whether their answers get their own closing.
	onUsedChange: (isOwnUsed: boolean) => void;
	// Called with their own closing as it is typed.
	onOwnChange: (ownBody: string) => void;
};

// "Alleen jij": the choice between DAC's closing and the member's own, and their own while they chose it.
const OwnClosing = ({
	everyoneSummary,
	ownBody,
	isOwnUsed,
	hasStoredOwn,
	isPhone,
	onUsedChange,
	onOwnChange,
}: OwnClosingProps) => (
	<>
		<section className="mail-closing-section">
			<Title
				text={isPhone ? 'Welke afsluiting' : 'Welke afsluiting krijg jij'}
				size={getSectionTitleSize(isPhone)}
				element="h2"
			/>
			<RadioGroup
				ariaLabel="Welke afsluiting krijg jij"
				variant="list"
				value={isOwnUsed ? 'own' : 'everyone'}
				items={[
					{
						value: 'everyone',
						label: 'Die van DAC',
						description: everyoneSummary,
					},
					{
						value: 'own',
						label: 'Mijn eigen',
						description: isPhone ? 'Alleen onder jouw antwoorden' : 'Alleen voor jouw antwoorden',
					},
				]}
				onValueChange={(value) => onUsedChange(value === 'own')}
			/>
			{!isOwnUsed && hasStoredOwn && (
				<p className="body is-small mail-closing-note">
					<Icon name="info" />
					Je eigen afsluiting blijft bewaard. Kies Mijn eigen om hem weer te gebruiken.
				</p>
			)}
		</section>
		{isOwnUsed && (
			<section className="mail-closing-section">
				<Title
					text="Jouw afsluiting"
					size={getSectionTitleSize(isPhone)}
					element="h2"
				/>
				<RichTextField
					value={ownBody}
					ariaLabel="Jouw afsluiting"
					tokens={CLOSING_TOKENS}
					media={MAIL_CLOSING_BANNER}
					onValueChange={onOwnChange}
				/>
				{!isPhone && (
					<p className="body is-small mail-closing-note">
						<Icon name="info" />
						In één antwoord pas je hem aan in het antwoordveld.
					</p>
				)}
			</section>
		)}
	</>
);

type MailClosingPreviewProps = {
	// The closing under the mail, with the name filled in.
	closing: string;
	// For a web developer and the Oyabun looking at DAC's closing, the choice whose name fills it in ("Bekijk als").
	// Defaults to none.
	viewAs?: MailClosingViewAs;
};

// The mail as Lisa gets it, on a cream panel: who it is from, a short answer, and under it the closing with the picture
// of DAC's leaves and name.
const MailClosingPreview = ({
	closing,
	viewAs,
}: MailClosingPreviewProps) => (
	<section
		className="mail-closing-preview"
		aria-label="Zo krijgt Lisa een antwoord"
	>
		<div className="mail-closing-preview-head">
			<p className="body is-small mail-closing-preview-title">
				<Icon name="eye" />
				Zo krijgt Lisa een antwoord
			</p>
			{viewAs && (
				<div className="mail-closing-preview-view-as">
					<span className="body is-small mail-closing-preview-view-as-label">Bekijk als</span>
					<Avatar
						src={viewAs.avatar.src}
						name={viewAs.avatar.name}
						size={24}
					/>
					<Select
						variant="chip"
						ariaLabel="Bekijk als"
						value={viewAs.value}
						items={viewAs.items}
						onValueChange={viewAs.onValueChange}
					/>
				</div>
			)}
		</div>
		<article className="mail-closing-mail">
			<div className="mail-closing-mail-from">
				<Media
					variant="plain"
					src="/media/dac-logo.svg"
					alt=""
					size={40}
					ratio="1by1"
				/>
				<div className="mail-closing-mail-sender">
					<p className="body is-small mail-closing-mail-sender-name">Dutch Anime Community</p>
					<p className="body is-caption mail-closing-mail-meta">{FORMS_MAILBOX_ADDRESS}</p>
				</div>
				<p className="body is-caption mail-closing-mail-meta">14:31</p>
			</div>
			<Title
				text="Re: Samen een avond organiseren?"
				size={4}
				element="h3"
			/>
			<p className="body is-caption mail-closing-mail-meta">Aan Lisa Jansen</p>
			<Content
				value="<p>Hoi Lisa,</p><p>Zaterdag 13 maart past ons. Zullen we volgende week even bellen over de quizavond?</p>"
				size="standard"
				className="mail-closing-mail-text"
			/>
			<div className="mail-closing-mail-closing">
				<Tag
					value="Afsluiting"
					tone="butter"
					isPill
				/>
				<Content
					value={closing}
					size="standard"
				/>
				<Media
					variant={MAIL_BANNER.variant}
					src={MAIL_BANNER.src}
					alt={MAIL_BANNER.alt}
					size={MAIL_BANNER.size}
					ratio={MAIL_BANNER.ratio}
					mode={MAIL_BANNER.mode}
				/>
			</div>
		</article>
	</section>
);

type MailClosingTailProps = {
	// The closing under the mail, with the name filled in.
	closing: string;
	// The grey line above the mail: to whom and about what, or, while a web developer looks at DAC's closing, whose
	// answer it is ("Als Name antwoordt · aan Lisa Jansen").
	meta: string;
};

// On the flat page of a phone, the end of the mail as Lisa gets it: to whom, its last line, and the closing with the
// picture of DAC's leaves and name.
const MailClosingTail = ({
	closing,
	meta,
}: MailClosingTailProps) => (
	<section className="mail-closing-section mail-closing-tail">
		<Title
			text="Zo krijgt Lisa het"
			size="caption-caps"
			element="h2"
		/>
		<p className="body is-caption mail-closing-tail-meta">{meta}</p>
		<p className="body is-small mail-closing-tail-text">Zullen we volgende week even bellen over de quizavond?</p>
		<div className="mail-closing-tail-closing">
			<Content
				value={closing}
				size="standard"
			/>
			<Media
				variant={MAIL_BANNER.variant}
				src={MAIL_BANNER.src}
				alt={MAIL_BANNER.alt}
				size={MAIL_BANNER.size}
				ratio={MAIL_BANNER.ratio}
				mode={MAIL_BANNER.mode}
			/>
		</div>
	</section>
);

const MailClosingPage = () => {
	const { own } = useDashboard();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const closings = useQuery(closingsQuery(own));
	const save = useSaveMailClosings();
	const [scope, setScope] = useState<MailClosingScope>(own.isWebDeveloper ? 'everyone' : 'own');
	// What the member typed or chose, over the loaded closings: undefined until they change something.
	const [draft, setDraft] = useState<MailClosingDraft>();
	// Whose name fills in DAC's closing in the preview ("Bekijk als"), as a member id; null for the member's own.
	const [previewMemberId, setPreviewMemberId] = useState<string | null>(null);
	const leaveGuard = useLeaveGuard(draft !== undefined);
	const loaded = closings.data;
	// "Voor iedereen" is read only for anyone but a web developer, so it has nothing to save.
	const canSave = scope === 'own' || own.isWebDeveloper;
	// A closing is never empty; one without words is not saved.
	const hasEmptyClosing = draft !== undefined && (draft.everyone === '' || draft.ownBody === '');

	// Saves what changed against the loaded closings; the member's own is made only once they chose it. Then the page it
	// was leaving for opens, when saving was asked on the way out.
	const handleSave = (loadedClosings: LoadedMailClosings, onSaved?: () => void) => {
		if (!draft) {
			return;
		}

		const storedOwn = loadedClosings.own;
		const hasOwnChange = storedOwn
			? draft.ownBody !== storedOwn.body || draft.isOwnUsed !== storedOwn.is_used
			: draft.isOwnUsed;

		save.mutate({
			ownMemberId: own.id,
			everyone: draft.everyone === loadedClosings.everyone ? undefined : draft.everyone,
			own: hasOwnChange
				? {
					body: draft.ownBody,
					is_used: draft.isOwnUsed,
					isStored: storedOwn !== null,
				}
				: undefined,
		}, {
			onSuccess: () => {
				setDraft(undefined);
				onSaved?.();
			},
		});
	};

	return (
		<div className="mail-closing">
			<DashboardPage
				facts={isPhone
					? undefined
					: [{
						icon: 'edit',
						text: 'Wat onder elk antwoord uit Berichten staat',
					}]}
				actions={canSave && loaded
					? [
						{
							value: 'Opslaan',
							disabled: !draft || hasEmptyClosing,
							isPending: save.isPending,
							onClick: () => handleSave(loaded),
						},
					]
					: undefined}
				query={closings}
				failedText="De afsluiting is niet geladen."
			>
				{(loadedClosings) => {
					const shown = draft ?? toMailClosingDraft(loadedClosings);
					const ownMember = {
						id: own.id,
						name: own.name,
						avatarUrl: own.avatarUrl,
					};
					const previewMembers = findPreviewMembers(loadedClosings, ownMember);
					const previewMember = previewMembers.find((member) => String(member.id) === previewMemberId) ?? ownMember;
					// A web developer and the Oyabun look at DAC's closing as someone else gets it: list_mailbox_holders()
					// answers only them.
					const isViewingAs = scope === 'everyone' && loadedClosings.previewMembers.length > 0;
					const previewName = isViewingAs ? previewMember.name : own.name;
					// Under "Alleen jij" the mail ends in the closing the member's answers get.
					const previewClosing = scope === 'own' && shown.isOwnUsed ? shown.ownBody : shown.everyone;

					// Every change goes into the draft, over what the page shows now.
					const updateDraft = (change: Partial<MailClosingDraft>) => setDraft({
						...shown,
						...change,
					});

					return (
						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 4,
								}}
								className="mail-closing-settings"
							>
								<Stack>
									<SegmentedControl
										ariaLabel="Welke afsluiting"
										variant={isPhone ? 'tabs' : 'track'}
										value={scope}
										items={[
											{
												value: 'everyone',
												label: 'Voor iedereen',
												icon: isPhone ? undefined : 'users',
											},
											{
												value: 'own',
												label: 'Alleen jij',
												icon: isPhone ? undefined : 'user',
											},
										]}
										onValueChange={setScope}
									/>
									{scope === 'everyone' ? (
										<EveryoneClosing
											closing={shown.everyone}
											name={own.name}
											canChange={own.isWebDeveloper}
											isPhone={isPhone}
											onChange={(everyone) => updateDraft({ everyone })}
										/>
									) : (
										<OwnClosing
											everyoneSummary={summarizeClosing(fillClosing(shown.everyone, own.name))}
											ownBody={shown.ownBody}
											isOwnUsed={shown.isOwnUsed}
											hasStoredOwn={loadedClosings.own !== null}
											isPhone={isPhone}
											onUsedChange={(isOwnUsed) => updateDraft({ isOwnUsed })}
											onOwnChange={(ownBody) => updateDraft({ ownBody })}
										/>
									)}
									{scope === 'everyone' && loadedClosings.ownClosingMembers && (
										<OwnClosingCount members={loadedClosings.ownClosingMembers} />
									)}
									{isPhone && (
										<MailClosingTail
											closing={fillClosing(previewClosing, previewName)}
											meta={scope === 'everyone' && own.isWebDeveloper
												? `Als ${getFirstName(previewName)} antwoordt · aan Lisa Jansen`
												: 'Aan Lisa Jansen · Re: Samen een avond organiseren?'}
										/>
									)}
								</Stack>
							</Column>
							{!isPhone && (
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<MailClosingPreview
										closing={fillClosing(previewClosing, previewName)}
										viewAs={isViewingAs
											? {
												value: String(previewMember.id),
												items: previewMembers.map((member) => ({
													value: String(member.id),
													label: member.name,
												})),
												avatar: {
													src: previewMember.avatarUrl,
													name: previewMember.name,
												},
												onValueChange: setPreviewMemberId,
											}
											: undefined}
									/>
								</Column>
							)}
						</Columns>
					);
				}}
			</DashboardPage>
			<Modal
				open={leaveGuard.isAsking}
				title="Je afsluiting is niet opgeslagen"
				text="Sla hem op voor je teruggaat, of laat je wijzigingen vallen."
				confirmLabel="Opslaan"
				isConfirmDisabled={hasEmptyClosing}
				isConfirmPending={save.isPending}
				cancelLabel="Verder bewerken"
				action={{
					value: 'Niet opslaan',
					variant: 'text-danger',
					onClick: () => {
						setDraft(undefined);
						leaveGuard.leave();
					},
				}}
				onConfirm={() => loaded && handleSave(loaded, leaveGuard.leave)}
				onClose={leaveGuard.stay}
			/>
		</div>
	);
};

export default MailClosingPage;
