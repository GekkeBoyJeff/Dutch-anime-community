'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useBanMember } from '@/data/members/bans';
import type { NewBan } from '@/data/members/bans';
import { dossierQuery } from '@/data/members/dossier';
import type { Dossier, DossierTicket, DossierWarn } from '@/data/members/dossier';
import { useAddLink } from '@/data/members/links';
import type { NewLink } from '@/data/members/links';
import type { NewWarn } from '@/data/members/warns';
import { useGiveWarn, useRevokeWarn } from '@/data/members/warns';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess, isClosedToViewer } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import BanDialog from '@/materials/dashboard/members/BanDialog/BanDialog';
import LinkDialog from '@/materials/dashboard/members/LinkDialog/LinkDialog';
import LinksTab from '@/materials/dashboard/members/LinksTab/LinksTab';
import MemberOverviewTab from '@/materials/dashboard/members/MemberOverviewTab/MemberOverviewTab';
import NotesTab from '@/materials/dashboard/members/NotesTab/NotesTab';
import RevokeWarnDialog from '@/materials/dashboard/members/RevokeWarnDialog/RevokeWarnDialog';
import TicketRows from '@/materials/dashboard/members/TicketRows/TicketRows';
import WarnDialog from '@/materials/dashboard/members/WarnDialog/WarnDialog';

import '@/materials/dashboard/members/members.scss';
import './DossierPage.scss';

// A member's dossier, at /dashboard/leden/lid/?id=…: where they stand (yellow and red warns, a ban), their details and
// their history, with tabs for the notes, the tickets they were in and the links. It is one static page for
// every member, because the site is a static export.

// The parts of a dossier, as tabs: ?deel= in the address.
type MemberTab = 'overzicht' | 'notities' | 'tickets' | 'koppelingen';

const PARTS: MemberTab[] = ['notities', 'tickets', 'koppelingen'];

// The ban dialog, when it is open: from the button "Ban" (empty), or by itself after a second red (filled in).
type BanRequest = {
	reason: string;
	ticket?: DossierTicket;
};

// What the dossier's header needs besides the dossier.
type DossierHeaderContext = {
	part: MemberTab;
	isOwnDossier: boolean;
	canReadTickets: boolean;
	onBan: () => void;
	onWarn: () => void;
	onAddLink: () => void;
};

// The header: "Lid" until the dossier has loaded, or when it does not exist; then the member's name, face, handle and
// since when, "Ban" and "Warn geven" (on a phone also "Koppeling toevoegen" on "Koppelingen"), and the tabs with counts.
const getDossierHeader = (dossier: Dossier | undefined, {
	part,
	isOwnDossier,
	canReadTickets,
	onBan,
	onWarn,
	onAddLink,
}: DossierHeaderContext): DashboardPageHeader => {
	if (!dossier) {
		return { title: 'Lid' };
	}

	const { member } = dossier;
	const pageUrl = `/dashboard/leden/lid/?id=${member.id}`;
	const currentPath = part === 'overzicht' ? pageUrl : `${pageUrl}&deel=${part}`;
	// On a phone "Ban" and "Warn geven" stay under the title. Under "Koppelingen" a phone shows neither, but "Koppeling
	// toevoegen" as the round button at the bottom of the screen; from the tablet up that button is in the card instead.
	const isLinksPart = part === 'koppelingen';

	return {
		currentPath,
		title: member.name,
		avatar: { src: member.avatarUrl },
		facts: [
			{ text: member.handle },
			{ text: `Lid sinds ${formatDate(member.memberSince, 'monthWithYear')}` },
		],
		actions: [
			{
				value: 'Ban',
				variant: 'outline',
				icon: 'ban',
				disabled: dossier.standingBan !== undefined || isOwnDossier,
				onClick: onBan,
				phonePlace: isLinksPart ? 'hidden' : 'inline',
			},
			{
				value: 'Warn geven',
				icon: 'flag',
				disabled: isOwnDossier,
				onClick: onWarn,
				phonePlace: isLinksPart ? 'hidden' : 'inline',
			},
			...(isLinksPart
				? [{
					value: 'Koppeling toevoegen',
					variant: 'outline' as const,
					icon: 'plus' as const,
					onClick: onAddLink,
					isPhoneOnly: true,
				}]
				: []),
		],
		tabs: [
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
		],
	};
};

// "Warn geven" and "Ban" open their dialogs. A second red warn is a reason to ban, so after a warn that makes a second
// red the ban dialog opens by itself, filled in with "Tweede rode warn". Opened from a ticket (&ticket=…), a new warn is
// about that ticket.
const DossierPage = () => {
	const searchParams = useSearchParams();
	const memberId = Number(searchParams.get('id'));
	const contextTicketId = Number(searchParams.get('ticket'));
	const part: MemberTab = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const dashboard = useDashboard();
	const { modules, own } = dashboard;
	const dossier = useQuery(dossierQuery(memberId));
	const giveWarn = useGiveWarn();
	const banMember = useBanMember();
	const addLink = useAddLink();
	const revokeWarn = useRevokeWarn();
	// ⌘K's "Warn geven aan …" opens the member with ?warn=1, so the dialog is open at once.
	const [isWarnOpen, setIsWarnOpen] = useState(searchParams.get('warn') === '1');
	const [banRequest, setBanRequest] = useState<BanRequest>();
	const [isLinkOpen, setIsLinkOpen] = useState(false);
	const [warnToRevoke, setWarnToRevoke] = useState<DossierWarn>();
	const canEdit = hasEditAccess(modules, 'members');
	// Tickets are for the moderation ranks only; the map leaves the page out for anyone else.
	const canReadTickets = !isClosedToViewer(dashboard, '/dashboard/leden/tickets/');
	const loadedDossier = dossier.data ?? undefined;
	const contextTicket = loadedDossier?.tickets.find((ticket) => ticket.id === contextTicketId);
	// Nobody warns, bans or revokes a warn of themselves (the database refuses it), so their own dossier offers none of
	// those buttons.
	const isOwnDossier = memberId === own.id;
	// "Intrekken" in the history, for a warn that counts.
	const canRevoke = canEdit && !isOwnDossier;

	// Each dialog closes once its save is done and the dossier has loaded again.
	const handleGiveWarn = (warn: NewWarn) => giveWarn.mutate(warn, {
		onSuccess: (isBanSuggested) => {
			setIsWarnOpen(false);

			if (isBanSuggested) {
				setBanRequest({
					reason: 'Tweede rode warn',
					ticket: warn.ticket,
				});
			}
		},
	});

	const handleBan = (ban: NewBan) => banMember.mutate(ban, {
		onSuccess: () => setBanRequest(undefined),
	});

	const handleAddLink = (link: NewLink) => addLink.mutate(link, {
		onSuccess: () => setIsLinkOpen(false),
	});

	const handleRevoke = (warn: DossierWarn, reason: string) => revokeWarn.mutate({
		warnId: warn.id,
		reason,
	}, {
		onSuccess: () => setWarnToRevoke(undefined),
	});

	return (
		<div className="dossier">
			<DashboardPage
				{...getDossierHeader(loadedDossier, {
					part,
					isOwnDossier,
					canReadTickets,
					onBan: () => setBanRequest({
						reason: '',
						ticket: contextTicket,
					}),
					onWarn: () => setIsWarnOpen(true),
					onAddLink: () => setIsLinkOpen(true),
				})}
				query={dossier}
				failedText="Het dossier is niet geladen."
				missing={{
					title: 'Dit lid bestaat niet',
					text: 'Misschien klopt de link niet.',
					action: {
						value: 'Naar Iedereen',
						url: '/dashboard/leden/',
					},
				}}
			>
				{(loaded) => (
					<>
						{part === 'overzicht' && (
							<MemberOverviewTab
								dossier={loaded}
								onRevoke={canRevoke ? setWarnToRevoke : undefined}
							/>
						)}

						{part === 'notities' && (
							<NotesTab
								memberId={loaded.member.id}
								items={loaded.notes}
								archivedItems={loaded.archivedNotes}
								canEdit={canEdit}
							/>
						)}

						{part === 'tickets' && canReadTickets && loaded.tickets.length > 0 && <TicketRows items={loaded.tickets} />}

						{part === 'tickets' && canReadTickets && loaded.tickets.length === 0 && (
							<EmptyState
								amelia="peeking"
								text={`${loaded.member.name} zat nog in geen enkel ticket.`}
							/>
						)}

						{part === 'koppelingen' && (
							<LinksTab
								name={loaded.member.name}
								items={loaded.links}
								canEdit={canEdit}
								onAdd={() => setIsLinkOpen(true)}
							/>
						)}

						{isWarnOpen && !isOwnDossier && (
							<WarnDialog
								member={loaded.member}
								standing={loaded.standing}
								tickets={loaded.tickets}
								fixedTicket={contextTicket}
								isPending={giveWarn.isPending}
								onClose={() => setIsWarnOpen(false)}
								onConfirm={handleGiveWarn}
							/>
						)}

						{banRequest && (
							<BanDialog
								member={loaded.member}
								reason={banRequest.reason}
								ticket={banRequest.ticket}
								isPending={banMember.isPending}
								onClose={() => setBanRequest(undefined)}
								onConfirm={handleBan}
							/>
						)}

						{isLinkOpen && (
							<LinkDialog
								member={loaded.member}
								tickets={loaded.tickets}
								isPending={addLink.isPending}
								onClose={() => setIsLinkOpen(false)}
								onConfirm={handleAddLink}
							/>
						)}

						{warnToRevoke && (
							<RevokeWarnDialog
								warn={warnToRevoke}
								isPending={revokeWarn.isPending}
								onClose={() => setWarnToRevoke(undefined)}
								onConfirm={(reason) => handleRevoke(warnToRevoke, reason)}
							/>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default DossierPage;
