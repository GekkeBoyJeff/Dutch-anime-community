'use client';

import { useState } from 'react';

import { loadForDialog } from '@/data/loadForDialog';
import { formatList } from '@/lib/formatList';
import { getRoleName, INTERNAL_ROLES, isRank, RANK_LABELS } from '@/lib/ranksAndRoles';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Form from '@/materials/forms/Form/Form';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { loadAnnouncementReach } from '@/modules/notifications/data/notifications';

import AnnouncementPreview from './AnnouncementPreview/AnnouncementPreview';
import SendAnnouncementDialog from './SendAnnouncementDialog/SendAnnouncementDialog';

// The most characters send_announcement() takes, which checks them again for whoever calls it without this page: a
// phone shows a short title in full, and the whole text stands in "Meldingen".
const TITLE_MAX = 60;
const TEXT_MAX = 280;
const LINK_MAX = 300;

// Who it goes to, the first choice of the page.
const AUDIENCES = [
	{
		value: 'everyone',
		label: 'Iedereen',
		description: 'Elk lid in de Discord-server met een account',
		icon: 'users',
	},
	{
		value: 'roles',
		label: 'Bepaalde rollen',
		description: 'Kies er een of meer',
		icon: 'shield',
	},
];

// The roles of Beheer, as they can be ticked: the seven ranks, then the three internal roles.
const ROLES = [
	...Object.keys(RANK_LABELS).map((rank) => ({
		value: rank,
		label: RANK_LABELS[rank],
	})),
	...INTERNAL_ROLES.map((role) => ({
		value: role.key,
		label: role.label,
	})),
];

// An empty page, and the page once a notification is sent.
// audience: 'everyone' or 'roles', or '' before a choice.
// roles: The ticked ranks and internal roles, under "Bepaalde rollen".
// link: The link as it is typed or pasted.
const EMPTY_ANNOUNCEMENT = {
	audience: '',
	roles: [],
	title: '',
	text: '',
	link: '',
};

// The link as it is sent: an address of this site pasted from the address bar as its path ('/regels/'), anything else
// as it is typed, without spaces around it.
const toLinkPath = (typed) => {
	const link = typed.trim();

	return link.startsWith(`${window.location.origin}/`) ? link.slice(window.location.origin.length) : link;
};

// What is wrong with a link, in the words of its field; none for a page of this site or no link at all. As in
// send_announcement(): a page of this site starts with a / and holds no // and no backslash anywhere, because a push
// opens only this site, and a browser reads a backslash as / and drops . and .. from a path, so "//other.site",
// "/\other.site" and "/.//other.site" each lead elsewhere. The length is checked on the path, not as a limit on the
// field: a pasted address is longer than its path, and cut off it could lead to another page.
const findLinkProblem = (path) => {
	if (path === '') {
		return undefined;
	}

	if (!path.startsWith('/') || /\/\/|\\/.test(path)) {
		return 'Een push opent alleen een pagina van deze site. Plak het adres uit de adresbalk, of begin met één /.';
	}

	if (/\s/.test(path)) {
		return 'Een link heeft geen spaties.';
	}

	return path.length > LINK_MAX ? `Een link heeft hoogstens ${LINK_MAX} tekens.` : undefined;
};

// Who the page sends to, as the database takes it: "Iedereen" is every rank, as every member has one.
const toAudience = (draft) => {
	if (draft.audience === 'everyone') {
		return {
			ranks: Object.keys(RANK_LABELS),
			internalRoles: [],
		};
	}

	return {
		ranks: draft.roles.filter(isRank),
		internalRoles: draft.roles.filter((role) => !isRank(role)),
	};
};

// Who the page sends to, in words: for "Iedereen" the words on its card, for chosen roles their names in one sentence;
// '' before a choice or while no role is ticked.
const describeRecipients = (draft) => {
	if (draft.audience === 'everyone') {
		return AUDIENCES.find((choice) => choice.value === 'everyone').description;
	}

	return formatList(draft.roles.map(getRoleName));
};

/**
 * SendAnnouncementPage is "Melding versturen", at /dashboard/apps/melding-versturen/: an app of Apps with which the
 * Oyabun sends a notification of their own words to everyone or to chosen roles, optionally with a page a tap opens.
 * On a computer the notification stands beside the form as it is typed, with who it goes to, where a tap leads and
 * "Versturen" under it. A dialog says how many members it reaches and shows it once more before it goes. Only the
 * Oyabun sees the app, and the database refuses anyone else (private.can_send_announcements()).
 */
const SendAnnouncementPage = () => {
	const [draft, setDraft] = useState(EMPTY_ANNOUNCEMENT);
	// What the dialog before sending is about, from the click on "Versturen", so it does not change while it is open:
	// the props of SendAnnouncementDialog. Defaults to none: the dialog is closed.
	const [sending, setSending] = useState();
	const linkPath = toLinkPath(draft.link);
	const linkProblem = findLinkProblem(linkPath);
	const audience = toAudience(draft);
	const recipients = describeRecipients(draft);
	const isComplete = draft.audience !== ''
		&& audience.ranks.length + audience.internalRoles.length > 0
		&& draft.title.trim() !== ''
		&& draft.text.trim() !== ''
		&& linkProblem === undefined;

	const updateDraft = (change) => setDraft({
		...draft,
		...change,
	});

	// Opens the dialog before sending: "Versturen", or Enter in a field.
	const handleOpen = () => {
		if (!isComplete) {
			return;
		}

		const announcement = {
			...audience,
			title: draft.title.trim(),
			text: draft.text.trim(),
			url: linkPath,
		};

		return loadForDialog(() => loadAnnouncementReach(audience), (reach) => setSending({
			announcement,
			recipients,
			reach,
		}), 'Niet geladen hoeveel mensen hij bereikt. Probeer het opnieuw.');
	};

	// "Versturen", written once: below the desktop width the header puts it in the tab bar, from that width up the card
	// beside the form holds it, under what it sends.
	const sendAction = {
		value: 'Versturen',
		icon: 'send',
		disabled: !isComplete,
		onClick: handleOpen,
	};

	return (
		<DashboardPage
			title="Melding versturen"
			className="send-announcement"
			actions={[
				{
					...sendAction,
					isMobileOnly: true,
				},
			]}
		>
			<Columns>
				<Column span={{ desktop: 7 }}>
					<Form onSubmit={handleOpen}>
						<FieldSet legend="Naar">
							<RadioGroup
								ariaLabel="Naar"
								variant="card"
								columns={2}
								items={AUDIENCES}
								value={draft.audience}
								onValueChange={(value) => updateDraft({ audience: value })}
							/>
							{draft.audience === 'roles' && (
								<CheckboxGroup
									ariaLabel="Welke rollen"
									variant="card"
									columns={2}
									items={ROLES}
									value={draft.roles}
									onValueChange={(roles) => updateDraft({ roles })}
								/>
							)}
						</FieldSet>
						<Field
							label="Titel"
							count={{
								value: draft.title.length,
								max: TITLE_MAX,
							}}
						>
							<TextInput
								value={draft.title}
								maxLength={TITLE_MAX}
								onValueChange={(title) => updateDraft({ title })}
							/>
						</Field>
						<Field
							label="Tekst"
							count={{
								value: draft.text.length,
								max: TEXT_MAX,
							}}
						>
							<TextArea
								value={draft.text}
								maxLength={TEXT_MAX}
								rows={4}
								onValueChange={(text) => updateDraft({ text })}
							/>
						</Field>
						<Field
							label="Link · niet verplicht"
							description="Een pagina van de site of het dashboard, zoals /regels/. Zonder link opent een tik Meldingen, waar de hele tekst staat."
							error={linkProblem}
							isInvalid={linkProblem !== undefined}
						>
							<TextInput
								value={draft.link}
								placeholder="/regels/"
								onValueChange={(link) => updateDraft({ link })}
							/>
						</Field>
						<Hint
							icon="info"
							text="Een nieuw evenement, een wijziging, de herinnering, het rooster en een enquête sturen zelf al een melding: die hoef je hier niet te sturen."
						/>
						<Hint
							icon="bell"
							text="Alleen wie pushmeldingen heeft aangezet en Mededelingen aan heeft staan, krijgt een push. Er komt niets vanzelf in Discord."
						/>
					</Form>
				</Column>
				<Column
					span={{ desktop: 5 }}
					className="send-announcement-side"
				>
					<Card variant="filled">
						<p className="body is-caption send-announcement-side-caption">Zo staat hij in Meldingen</p>
						<AnnouncementPreview
							title={draft.title}
							text={draft.text}
							recipients={recipients}
							url={linkPath}
						/>
						<Button
							{...sendAction}
							isWide
						/>
					</Card>
				</Column>
			</Columns>

			{sending && (
				<SendAnnouncementDialog
					announcement={sending.announcement}
					recipients={sending.recipients}
					reach={sending.reach}
					onClose={() => setSending(undefined)}
					onSent={() => {
						setSending(undefined);
						setDraft(EMPTY_ANNOUNCEMENT);
					}}
				/>
			)}
		</DashboardPage>
	);
};

export default SendAnnouncementPage;
