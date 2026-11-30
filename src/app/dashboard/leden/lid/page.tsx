'use client';

// 'use client' makes this page also run in the browser: it reads ?id= from the address and loads the dossier there.

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatWhen';
import { getStanding, getStandingTag } from '@/lib/getStanding';
import Alert from '@/materials/basics/Alert/Alert';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import WarnStatus from '@/materials/dashboard/WarnStatus/WarnStatus';

import TicketRows from '../TicketRows';

import BanDialog from './BanDialog';
import History, { buildHistory } from './History';
import LinkDialog from './LinkDialog';
import LinksTab from './LinksTab';
import type { Dossier, DossierTicket, DossierWarn } from './loadDossier';
import { loadDossier } from './loadDossier';
import NotesTab from './NotesTab';
import RevokeDialog from './RevokeDialog';
import WarnDialog from './WarnDialog';

import '../leden.scss';

// A member's dossier, at /dashboard/leden/lid/?id=…: where they stand (yellow and red warns, a ban), their details and
// their history, with tabs for the notes, the tickets they were in and the koppelingen. It is one static page for
// every member, because the site is a static export.

// The parts of a dossier, as tabs: ?deel= in the address.
type MemberTab = 'overzicht' | 'notities' | 'tickets' | 'koppelingen';

const PARTS: MemberTab[] = ['notities', 'tickets', 'koppelingen'];

type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; dossier: Dossier };

// The ban dialog, when it is open: from the button "Ban" (empty), or by itself after a second red (filled in).
type BanRequest = {
	reason: string;
	ticket?: DossierTicket;
};

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});

// A Discord ID in groups of four digits, so it is easier to read and compare: "4127 0981 3346".
const groupDigits = (discordId: string): string => discordId.replace(/(\d{4})(?=\d)/g, '$1 ');

// The ban comes first when there is one. "Warn geven" and "Ban" open their dialogs. A second red warn is a reason to
// ban, so after a warn that makes a second red the ban dialog opens by itself, filled in with "Tweede rode warn".
// Opened from a ticket (&ticket=…), a new warn is about that ticket.
const DossierPage = () => {
	const searchParams = useSearchParams();
	const memberId = Number(searchParams.get('id'));
	const contextTicketId = Number(searchParams.get('ticket'));
	const part: MemberTab = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	// ⌘K's "Warn geven aan …" opens the member with ?warn=1, so the dialog is open at once.
	const [isWarnOpen, setIsWarnOpen] = useState(searchParams.get('warn') === '1');
	const [banRequest, setBanRequest] = useState<BanRequest>();
	const [isLinkOpen, setIsLinkOpen] = useState(false);
	const [warnToRevoke, setWarnToRevoke] = useState<DossierWarn>();
	const membersModule = modules.find((module) => module.url === '/dashboard/leden/');
	const canEdit = hasEditAccess(modules, '/dashboard/leden/');
	// Tickets are for the moderation ranks only; the map leaves the page out for anyone else.
	const canReadTickets = (membersModule?.pages ?? []).some((page) => page.url === '/dashboard/leden/tickets/');
	const pageUrl = `/dashboard/leden/lid/?id=${memberId}`;

	const showDossier = useCallback(() => {
		loadDossier(memberId)
			.then((dossier) => setState(dossier ? {
				status: 'ready',
				dossier,
			} : { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [memberId]);

	useEffect(() => {
		showDossier();
	}, [showDossier]);

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={pageUrl}
					title="Lid"
				/>
				{state.status === 'failed' && (
					<InlineError
						text="Het dossier is niet geladen."
						onRetry={showDossier}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						title="Dit lid bestaat niet"
						text="Misschien klopt de link niet."
						action={{
							value: 'Naar Iedereen',
							url: '/dashboard/leden/',
						}}
					/>
				)}
			</>
		);
	}

	const { dossier } = state;
	const { member } = dossier;
	const standingBan = dossier.bans.find((ban) => !ban.liftedAt);
	const standing = getStanding(dossier.warns.map((warn) => ({
		colour: warn.colour,
		counts_until: warn.countsUntil,
		merged_into: warn.mergedInto,
		revoked_at: warn.revokedAt,
	})), standingBan !== undefined);
	const status = getStandingTag(standing);
	const contextTicket = dossier.tickets.find((ticket) => ticket.id === contextTicketId);
	// Your own warns are not yours to revoke, so your own dossier has no "Intrekken".
	const history = buildHistory(dossier, canEdit && !member.isViewer
		? (warnId) => setWarnToRevoke(dossier.warns.find((warn) => warn.id === warnId))
		: undefined);
	const linkedNames = dossier.links.map((link) => link.other.handle).join(', ');
	// On a phone "Ban" and "Warn geven" stay under the title. Under "Koppelingen" a phone shows neither, but "Koppeling
	// toevoegen" in the bar at the bottom of the screen; from the tablet up that button is in the card instead.
	const isLinksPart = part === 'koppelingen';

	const handleWarnGiven = (isBanSuggested: boolean, ticket?: DossierTicket) => {
		setIsWarnOpen(false);
		showDossier();

		if (isBanSuggested) {
			setBanRequest({
				reason: 'Tweede rode warn',
				ticket,
			});
		}
	};

	const handleBanned = () => {
		setBanRequest(undefined);
		showDossier();
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={part === 'overzicht' ? pageUrl : `${pageUrl}&deel=${part}`}
				title={member.name}
				avatar={{ src: member.avatarUrl }}
				facts={[
					{ text: member.handle },
					{ text: `Lid sinds ${MONTH_FORMAT.format(member.memberSince)}` },
				]}
				actions={[
					{
						value: 'Ban',
						variant: 'outline',
						icon: 'ban',
						disabled: standingBan !== undefined || member.isViewer,
						onClick: () => setBanRequest({
							reason: '',
							ticket: contextTicket,
						}),
						phonePlace: isLinksPart ? 'hidden' : 'inline',
					},
					{
						value: 'Warn geven',
						icon: 'flag',
						disabled: member.isViewer,
						onClick: () => setIsWarnOpen(true),
						phonePlace: isLinksPart ? 'hidden' : 'inline',
					},
					...(isLinksPart
						? [{
							value: 'Koppeling toevoegen',
							variant: 'outline' as const,
							icon: 'plus' as const,
							onClick: () => setIsLinkOpen(true),
							isPhoneOnly: true,
						}]
						: []),
				]}
				tabs={[
					{
						label: 'Overzicht',
						url: pageUrl,
					},
					{
						label: 'Notities',
						url: `${pageUrl}&deel=notities`,
						count: dossier.notes.length || undefined,
					},
					...(canReadTickets
						? [{
							label: 'Tickets',
							url: `${pageUrl}&deel=tickets`,
							count: dossier.tickets.length || undefined,
						}]
						: []),
					{
						label: 'Koppelingen',
						url: `${pageUrl}&deel=koppelingen`,
						count: dossier.links.length || undefined,
					},
				]}
			/>

			{part === 'overzicht' && (
				<div className="leden-stack">
					{standingBan && (
						<Alert
							variant="error"
							title={`Gebannen sinds ${LONG_DATE_FORMAT.format(new Date(standingBan.createdAt))}`}
							value={[
								standingBan.isAlsoInDiscord ? 'In Discord' : 'Alleen in het dashboard',
								standingBan.bannedBy && `door ${standingBan.bannedBy}`,
								standingBan.reason.charAt(0).toLowerCase() + standingBan.reason.slice(1),
							].filter(Boolean).join(' · ')}
						/>
					)}
					<Columns>
						<Column
							span={{
								default: 12,
								desktop: 5,
							}}
							className="leden-stack"
						>
							<Card header={<h2 className="title is-h4">Status</h2>}>
								<WarnStatus
									status={standingBan ? 'Ban' : status.value}
									tone={status.tone}
									yellow={standing.yellow}
									red={standingBan ? Math.max(standing.red, 2) : standing.red}
								/>
							</Card>
							{/* On a phone the dossier goes from the status straight to the history; the handle is in the header. */}
							<Card
								header={<h2 className="title is-h4">Gegevens</h2>}
								className="leden-details"
							>
								<FactList
									items={[
										{
											label: 'Discord',
											value: member.isInServer ? member.handle : `${member.handle} · niet meer in de server`,
										},
										{
											label: 'Discord-ID',
											value: groupDigits(member.discordId),
										},
										{
											label: 'Laatst gezien',
											value: member.lastSeenAt ? formatWhen(member.lastSeenAt, false) : 'Onbekend',
										},
										...(linkedNames
											? [{
												label: 'Gekoppeld',
												value: linkedNames,
											}]
											: []),
									]}
								/>
							</Card>
						</Column>
						<Column
							span={{
								default: 12,
								desktop: 7,
							}}
						>
							<History items={history} />
						</Column>
					</Columns>
				</div>
			)}

			{part === 'notities' && (
				<NotesTab
					memberId={member.id}
					items={history.filter((entry) => entry.kind === 'note')}
					canEdit={canEdit}
					onChange={showDossier}
				/>
			)}

			{part === 'tickets' && canReadTickets && dossier.tickets.length > 0 && <TicketRows items={dossier.tickets} />}

			{part === 'tickets' && canReadTickets && dossier.tickets.length === 0 && (
				<EmptyState
					amelia="peeking"
					text={`${member.name} zat nog in geen enkel ticket.`}
				/>
			)}

			{part === 'koppelingen' && (
				<LinksTab
					name={member.name}
					items={dossier.links}
					canEdit={canEdit}
					onAdd={() => setIsLinkOpen(true)}
					onChange={showDossier}
				/>
			)}

			{isWarnOpen && !member.isViewer && (
				<WarnDialog
					member={member}
					standing={standing}
					tickets={dossier.tickets}
					fixedTicket={contextTicket}
					onClose={() => setIsWarnOpen(false)}
					onGiven={handleWarnGiven}
				/>
			)}

			{banRequest && (
				<BanDialog
					member={member}
					reason={banRequest.reason}
					ticket={banRequest.ticket}
					onClose={() => setBanRequest(undefined)}
					onBanned={handleBanned}
				/>
			)}

			{isLinkOpen && (
				<LinkDialog
					member={member}
					tickets={dossier.tickets}
					onClose={() => setIsLinkOpen(false)}
					onAdded={() => {
						setIsLinkOpen(false);
						showDossier();
					}}
				/>
			)}

			{warnToRevoke && (
				<RevokeDialog
					warn={warnToRevoke}
					onClose={() => setWarnToRevoke(undefined)}
					onRevoked={() => {
						setWarnToRevoke(undefined);
						showDossier();
					}}
				/>
			)}
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const DossierPageWithSearchParams = () => (
	<Suspense>
		<DossierPage />
	</Suspense>
);

export default DossierPageWithSearchParams;
