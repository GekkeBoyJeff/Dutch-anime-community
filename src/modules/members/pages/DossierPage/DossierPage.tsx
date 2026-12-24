'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { buildDossierUrl, MEMBERS_URL } from '@/lib/urls/buildMemberUrls';
import type { MemberTab } from '@/lib/urls/buildMemberUrls';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import BanDialog from '@/modules/members/components/BanDialog/BanDialog';
import type { NewBan } from '@/modules/members/components/BanDialog/BanDialog';
import MemberLinkDialog from '@/modules/members/components/MemberLinkDialog/MemberLinkDialog';
import type { NewLink } from '@/modules/members/components/MemberLinkDialog/MemberLinkDialog';
import MemberLinksTab from '@/modules/members/components/MemberLinksTab/MemberLinksTab';
import MemberNotesTab from '@/modules/members/components/MemberNotesTab/MemberNotesTab';
import MemberOverviewTab from '@/modules/members/components/MemberOverviewTab/MemberOverviewTab';
import RevokeWarnDialog from '@/modules/members/components/RevokeWarnDialog/RevokeWarnDialog';
import WarnDialog from '@/modules/members/components/WarnDialog/WarnDialog';
import type { NewWarn } from '@/modules/members/components/WarnDialog/WarnDialog';
import { useBanMember } from '@/modules/members/data/bans';
import type { Dossier, DossierWarn } from '@/modules/members/data/dossier';
import { dossierQuery } from '@/modules/members/data/dossier';
import { useAddLink } from '@/modules/members/data/links';
import { useGiveWarn, useRevokeWarn } from '@/modules/members/data/warns';

// The tabs that &deel= can name; without one the dossier shows "Overzicht".
const PARTS: MemberTab[] = ['notities', 'koppelingen'];

// The ban dialog, when it is open: from the button "Ban" (empty), or by itself after a third red (filled in).
type BanRequest = {
	reason: string;
};

// What the dossier's header needs besides the dossier.
type DossierHeaderContext = {
	part: MemberTab;
	isOwnDossier: boolean;
	onBan: () => void;
	onWarn: () => void;
	onAddLink: () => void;
};

// The header: "Lid" until the dossier has loaded, or when it does not exist; then the member's name, face, handle and
// since when, "Ban" and "Warn geven" (below the desktop width also "Koppeling toevoegen" on "Koppelingen"), and the tabs
// with counts.
const getDossierHeader = (dossier: Dossier | undefined, {
	part,
	isOwnDossier,
	onBan,
	onWarn,
	onAddLink,
}: DossierHeaderContext): DashboardPageHeader => {
	if (!dossier) {
		return { title: 'Lid' };
	}

	const { member } = dossier;
	// Below the desktop width "Ban" and "Warn geven" stay in the header. Under "Koppelingen" "Koppeling toevoegen" is
	// the button in the tab bar instead, with "Ban" and "Warn geven" in the ⋯ menu beside it; a computer has that button
	// in the card.
	const isLinksPart = part === 'koppelingen';

	return {
		currentPath: buildDossierUrl(member.id, part),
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
				mobilePlace: isLinksPart ? 'bottom' : 'inline',
			},
			{
				value: 'Warn geven',
				icon: 'flag',
				disabled: isOwnDossier,
				onClick: onWarn,
				mobilePlace: isLinksPart ? 'bottom' : 'inline',
			},
			...(isLinksPart
				? [{
					value: 'Koppeling toevoegen',
					variant: 'outline' as const,
					icon: 'plus' as const,
					onClick: onAddLink,
					isMobileOnly: true,
				}]
				: []),
		],
		tabs: [
			{
				label: 'Overzicht',
				url: buildDossierUrl(member.id),
			},
			{
				label: 'Notities',
				url: buildDossierUrl(member.id, 'notities'),
				count: dossier.notes.length,
			},
			{
				label: 'Koppelingen',
				url: buildDossierUrl(member.id, 'koppelingen'),
				count: dossier.links.length,
			},
		],
	};
};

/**
 * DossierPage is a member's dossier, at /dashboard/leden/lid/?id=…: where they stand (yellow and red warns, a ban),
 * their details and their history, with tabs for the notes and the links. It is one static page for every member,
 * because the site is a static export.
 *
 * "Warn geven" and "Ban" open their dialogs. A third red warn is a reason to ban, so after a warn that makes a third
 * red the ban dialog opens by itself, filled in with "Derde rode warn".
 */
const DossierPage = () => {
	const searchParams = useSearchParams();
	const memberId = Number(searchParams.get('id'));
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
	const canEdit = hasEditAccess(modules, 'members');
	const loadedDossier = dossier.data ?? undefined;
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
				setBanRequest({ reason: 'Derde rode warn' });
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
		<DashboardPage
			{...getDossierHeader(loadedDossier, {
				part,
				isOwnDossier,
				onBan: () => setBanRequest({ reason: '' }),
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
					url: MEMBERS_URL,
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
						<MemberNotesTab
							memberId={loaded.member.id}
							items={loaded.notes}
							archivedItems={loaded.archivedNotes}
							canEdit={canEdit}
						/>
					)}

					{part === 'koppelingen' && (
						<MemberLinksTab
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
							isPending={giveWarn.isPending}
							onClose={() => setIsWarnOpen(false)}
							onConfirm={handleGiveWarn}
						/>
					)}

					{banRequest && (
						<BanDialog
							member={loaded.member}
							reason={banRequest.reason}
							isPending={banMember.isPending}
							onClose={() => setBanRequest(undefined)}
							onConfirm={handleBan}
						/>
					)}

					{isLinkOpen && (
						<MemberLinkDialog
							member={loaded.member}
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
	);
};

export default DossierPage;
