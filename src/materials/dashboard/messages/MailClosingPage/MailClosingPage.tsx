'use client';

// MailClosingPage is "Berichten › Afsluiting", at /dashboard/berichten/afsluiting/: the closing under every answer from
// Berichten. "Voor iedereen" is DAC's closing, which only the web developers change; under "Alleen jij" a member
// chooses DAC's or writes their own. Beside it, the end of a mail as the other person gets it, with the name filled in
// and DAC's logo, which is always under a closing and cannot be changed.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { OwnMember } from '@/data/me/viewer';
import { closingsQuery, useSaveMailClosings } from '@/data/messages/closings';
import type { LoadedMailClosings } from '@/data/messages/closings';
import type { PossibleMailboxHolder } from '@/data/messages/mailboxes';
import { useDashboard } from '@/hooks/useDashboard';
import { CLOSING_NAME, fillClosing, summarizeClosing } from '@/lib/messages/fillClosing';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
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
const buildPreviewMembers = (loaded: LoadedMailClosings, own: OwnMember): PossibleMailboxHolder[] => {
	if (loaded.previewMembers.some((member) => member.id === own.id)) {
		return loaded.previewMembers;
	}

	return [
		{
			id: own.id,
			name: own.name,
		},
		...loaded.previewMembers,
	];
};

// The line under "Naam wordt" for a web developer: how many members' answers get their own closing.
const formatOwnClosingCount = (count: number): string => {
	if (count === 0) {
		return 'Niemand heeft bij Alleen jij een eigen afsluiting.';
	}

	if (count === 1) {
		return '1 persoon heeft bij Alleen jij een eigen afsluiting.';
	}

	return `${count} mensen hebben bij Alleen jij een eigen afsluiting.`;
};

// DAC's logo under a closing, which nobody can change or take out.
const MailClosingLogo = () => (
	<div className="mail-closing-logo">
		<Media
			variant="plain"
			src="/media/dac-logo.svg"
			alt="Logo van de Dutch Anime Community"
			size={48}
			ratio="1by1"
		/>
		<p className="body is-small mail-closing-logo-text">Staat altijd onder elke afsluiting en kan niet weg</p>
	</div>
);

type EveryoneClosingCardsProps = {
	// DAC's closing as it stands on the page, with {name}.
	closing: string;
	// The signed-in member's name, which fills in the closing for whoever may not change it.
	name: string;
	// Whether the member may change it: only a web developer.
	canChange: boolean;
	// For a web developer, how many members' answers get their own closing; null for anyone else.
	ownClosingCount: number | null;
	// Called with the closing as it is typed.
	onChange: (closing: string) => void;
};

// "Voor iedereen": DAC's closing, written by a web developer and read by everyone else with their own name in it, and
// where the name comes from.
const EveryoneClosingCards = ({
	closing,
	name,
	canChange,
	ownClosingCount,
	onChange,
}: EveryoneClosingCardsProps) => (
	<Stack>
		<Card title="De afsluiting voor iedereen">
			{canChange ? (
				<RichTextField
					value={closing}
					ariaLabel="De afsluiting voor iedereen"
					tokens={CLOSING_TOKENS}
					onValueChange={onChange}
				/>
			) : (
				<Content
					value={fillClosing(closing, name)}
					size="standard"
				/>
			)}
			<MailClosingLogo />
			{!canChange && (
				<p className="body is-small mail-closing-note">{`Alleen web-developers passen deze aan. Naam wordt bij jou ${name}.`}</p>
			)}
		</Card>
		<Card title="Naam wordt">
			<Content
				value="<ol><li><strong>Weergavenaam</strong> uit Jij › Gegevens</li><li><strong>Discord-naam</strong> als er geen weergavenaam is</li></ol>"
				size="small"
			/>
			{ownClosingCount !== null && (
				<p className="body is-small mail-closing-note">{formatOwnClosingCount(ownClosingCount)}</p>
			)}
		</Card>
	</Stack>
);

type OwnClosingCardsProps = {
	// DAC's closing with the member's name, in short, beside "Die van DAC".
	everyoneSummary: string;
	// Their own closing as it stands on the page, with {name}.
	ownBody: string;
	// Whether their answers get their own closing.
	isOwnUsed: boolean;
	// Whether they saved a closing of their own before, which stays when they choose DAC's.
	hasStoredOwn: boolean;
	// Called with whether their answers get their own closing.
	onUsedChange: (isOwnUsed: boolean) => void;
	// Called with their own closing as it is typed.
	onOwnChange: (ownBody: string) => void;
};

// "Alleen jij": the choice between DAC's closing and the member's own, and their own while they chose it.
const OwnClosingCards = ({
	everyoneSummary,
	ownBody,
	isOwnUsed,
	hasStoredOwn,
	onUsedChange,
	onOwnChange,
}: OwnClosingCardsProps) => (
	<Stack>
		<Card title="Welke afsluiting krijg jij">
			<RadioGroup
				ariaLabel="Welke afsluiting krijg jij"
				variant="card"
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
						description: 'Alleen voor jouw antwoorden',
					},
				]}
				onValueChange={(value) => onUsedChange(value === 'own')}
			/>
			{!isOwnUsed && hasStoredOwn && (
				<p className="body is-small mail-closing-note">Je eigen afsluiting blijft bewaard. Kies Mijn eigen om hem weer te gebruiken.</p>
			)}
		</Card>
		{isOwnUsed && (
			<Card title="Jouw afsluiting">
				<RichTextField
					value={ownBody}
					ariaLabel="Jouw afsluiting"
					tokens={CLOSING_TOKENS}
					onValueChange={onOwnChange}
				/>
				<MailClosingLogo />
			</Card>
		)}
	</Stack>
);

type MailClosingPreviewProps = {
	// The closing under the mail, with the name filled in.
	closing: string;
	// For a web developer looking at DAC's closing, the choice whose name fills it in ("Bekijk als"). Defaults to none.
	viewAs?: SelectProps;
};

// The end of a mail as the other person gets it: a short answer, the closing and DAC's logo under it.
const MailClosingPreview = ({
	closing,
	viewAs,
}: MailClosingPreviewProps) => (
	<Card title="Zo krijgt Lisa een antwoord">
		{viewAs && (
			<Field label="Bekijk als">
				<Select
					size="small"
					value={viewAs.value}
					items={viewAs.items}
					onValueChange={viewAs.onValueChange}
				/>
			</Field>
		)}
		<div className="mail-closing-mail">
			<p className="body is-small mail-closing-mail-meta">Van Dutch Anime Community · contact@dutchanimecommunity.nl</p>
			<Title
				value="Re: Samen een avond organiseren?"
				size={4}
				element="h3"
			/>
			<p className="body is-small mail-closing-mail-meta">Aan Lisa Jansen</p>
			<Content
				value="<p>Hoi Lisa,</p><p>Zaterdag 13 maart past ons. Zullen we volgende week even bellen over de quizavond?</p>"
				size="standard"
			/>
			<Content
				value={closing}
				size="standard"
				className="mail-closing-mail-closing"
			/>
			<Media
				variant="plain"
				src="/media/dac-logo.svg"
				alt="Logo van de Dutch Anime Community"
				size={64}
				ratio="1by1"
			/>
		</div>
	</Card>
);

const MailClosingPage = () => {
	const { own } = useDashboard();
	const closings = useQuery(closingsQuery(own.isWebDeveloper));
	const save = useSaveMailClosings();
	const [scope, setScope] = useState<MailClosingScope>(own.isWebDeveloper ? 'everyone' : 'own');
	// What the member typed or chose, over the loaded closings: undefined until they change something.
	const [draft, setDraft] = useState<MailClosingDraft>();
	// Whose name fills in DAC's closing in the preview ("Bekijk als"), as a member id; null for the member's own.
	const [previewMemberId, setPreviewMemberId] = useState<string | null>(null);
	const loaded = closings.data;
	// "Voor iedereen" is read only for anyone but a web developer, so it has nothing to save.
	const canSave = scope === 'own' || own.isWebDeveloper;
	// A closing is never empty; one without words is not saved.
	const hasEmptyClosing = draft !== undefined && (draft.everyone === '' || draft.ownBody === '');

	// Saves what changed against the loaded closings; the member's own is made only once they chose it.
	const handleSave = (loadedClosings: LoadedMailClosings) => {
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
			onSuccess: () => setDraft(undefined),
		});
	};

	return (
		<div className="mail-closing">
			<DashboardPage
				actions={canSave && loaded
					? [
						{
							value: 'Opslaan',
							icon: 'check',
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
					const previewMembers = buildPreviewMembers(loadedClosings, own);
					const previewMember = previewMembers.find((member) => String(member.id) === previewMemberId);
					// Only a web developer looks at DAC's closing as someone else gets it: list_mailbox_holders() answers
					// only them.
					const isViewingAs = scope === 'everyone' && own.isWebDeveloper;
					const previewName = isViewingAs && previewMember ? previewMember.name : own.name;
					// Under "Alleen jij" the mail ends in the closing the member's answers get.
					const previewClosing = scope === 'own' && shown.isOwnUsed ? shown.ownBody : shown.everyone;

					// Every change goes into the draft, over what the page shows now.
					const updateDraft = (change: Partial<MailClosingDraft>) => setDraft({
						...shown,
						...change,
					});

					return (
						<>
							<p className="body mail-closing-intro">Wat onder elk antwoord uit Berichten staat</p>
							<SegmentedControl
								ariaLabel="Welke afsluiting"
								value={scope}
								items={[
									{
										value: 'everyone',
										label: 'Voor iedereen',
									},
									{
										value: 'own',
										label: 'Alleen jij',
									},
								]}
								onValueChange={setScope}
							/>
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: 7,
									}}
								>
									{scope === 'everyone' ? (
										<EveryoneClosingCards
											closing={shown.everyone}
											name={own.name}
											canChange={own.isWebDeveloper}
											ownClosingCount={loadedClosings.ownClosingCount}
											onChange={(everyone) => updateDraft({ everyone })}
										/>
									) : (
										<OwnClosingCards
											everyoneSummary={summarizeClosing(fillClosing(shown.everyone, own.name))}
											ownBody={shown.ownBody}
											isOwnUsed={shown.isOwnUsed}
											hasStoredOwn={loadedClosings.own !== null}
											onUsedChange={(isOwnUsed) => updateDraft({ isOwnUsed })}
											onOwnChange={(ownBody) => updateDraft({ ownBody })}
										/>
									)}
								</Column>
								<Column
									span={{
										default: 12,
										desktop: 5,
									}}
								>
									<MailClosingPreview
										closing={fillClosing(previewClosing, previewName)}
										viewAs={isViewingAs
											? {
												value: previewMemberId ?? String(own.id),
												items: previewMembers.map((member) => ({
													value: String(member.id),
													label: member.name,
												})),
												onValueChange: setPreviewMemberId,
											}
											: undefined}
									/>
								</Column>
							</Columns>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default MailClosingPage;
