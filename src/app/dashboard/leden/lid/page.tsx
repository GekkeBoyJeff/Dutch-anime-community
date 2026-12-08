'use client';

// 'use client' makes this page also run in the browser: it reads ?id= from the address and loads the dossier there.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import TicketRows from '../_parts/TicketRows';

import { dossierQuery } from './_data/loadDossier';
import type { DossierTicket, DossierWarn } from './_data/loadDossier';
import { useAddLink } from './_data/useAddLink';
import type { NewLink } from './_data/useAddLink';
import { useBanMember } from './_data/useBanMember';
import type { NewBan } from './_data/useBanMember';
import { useGiveWarn } from './_data/useGiveWarn';
import type { NewWarn } from './_data/useGiveWarn';
import { useRevokeWarn } from './_data/useRevokeWarn';
import BanDialog from './_parts/BanDialog';
import LinkDialog from './_parts/LinkDialog';
import LinksTab from './_parts/LinksTab';
import NotesTab from './_parts/NotesTab';
import OverviewTab from './_parts/OverviewTab';
import RevokeDialog from './_parts/RevokeDialog';
import WarnDialog from './_parts/WarnDialog';

import '../members.scss';
import './dossier.scss';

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

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});

// "Warn geven" and "Ban" open their dialogs. A second red warn is a reason to ban, so after a warn that makes a second
// red the ban dialog opens by itself, filled in with "Tweede rode warn". Opened from a ticket (&ticket=…), a new warn is
// about that ticket.
const DossierPage = () => {
	const searchParams = useSearchParams();
	const memberId = Number(searchParams.get('id'));
	const contextTicketId = Number(searchParams.get('ticket'));
	const part: MemberTab = PARTS.find((name) => name === searchParams.get('deel')) ?? 'overzicht';
	const { modules, own } = useDashboard();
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
	const membersModule = modules.find((module) => module.url === '/dashboard/leden/');
	const canEdit = hasEditAccess(modules, '/dashboard/leden/');
	// Tickets are for the moderation ranks only; the map leaves the page out for anyone else.
	const canReadTickets = (membersModule?.pages ?? []).some((page) => page.url === '/dashboard/leden/tickets/');
	const pageUrl = `/dashboard/leden/lid/?id=${memberId}`;
	const loadedDossier = dossier.data ?? undefined;
	const member = loadedDossier?.member;
	const contextTicket = loadedDossier?.tickets.find((ticket) => ticket.id === contextTicketId);
	// Nobody warns, bans or revokes a warn of themselves (the database refuses it), so their own dossier offers none of
	// those buttons.
	const isOwnDossier = memberId === own.id;
	// "Intrekken" in the history, for a warn that counts.
	const canRevoke = canEdit && !isOwnDossier;
	// On a phone "Ban" and "Warn geven" stay under the title. Under "Koppelingen" a phone shows neither, but "Koppeling
	// toevoegen" as the round button at the bottom of the screen; from the tablet up that button is in the card instead.
	const isLinksPart = part === 'koppelingen';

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
				currentPath={part === 'overzicht' ? pageUrl : `${pageUrl}&deel=${part}`}
				title={member?.name ?? 'Lid'}
				avatar={member && { src: member.avatarUrl }}
				facts={member && [
					{ text: member.handle },
					{ text: `Lid sinds ${MONTH_FORMAT.format(member.memberSince)}` },
				]}
				actions={member && [
					{
						value: 'Ban',
						variant: 'outline',
						icon: 'ban',
						disabled: loadedDossier?.standingBan !== undefined || isOwnDossier,
						onClick: () => setBanRequest({
							reason: '',
							ticket: contextTicket,
						}),
						phonePlace: isLinksPart ? 'hidden' : 'inline',
					},
					{
						value: 'Warn geven',
						icon: 'flag',
						disabled: isOwnDossier,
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
				tabs={loadedDossier && [
					{
						label: 'Overzicht',
						url: pageUrl,
					},
					{
						label: 'Notities',
						url: `${pageUrl}&deel=notities`,
						count: loadedDossier.notes.length || undefined,
					},
					...(canReadTickets
						? [{
							label: 'Tickets',
							url: `${pageUrl}&deel=tickets`,
							count: loadedDossier.tickets.length || undefined,
						}]
						: []),
					{
						label: 'Koppelingen',
						url: `${pageUrl}&deel=koppelingen`,
						count: loadedDossier.links.length || undefined,
					},
				]}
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
							<OverviewTab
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
							<RevokeDialog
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

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const DossierPageWithSearchParams = () => (
	<Suspense>
		<DossierPage />
	</Suspense>
);

export default DossierPageWithSearchParams;
