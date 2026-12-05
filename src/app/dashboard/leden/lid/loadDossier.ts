// What: loads everything a member's dossier shows: who they are, their warns, bans, notes, koppelingen and the tickets
// they were in, shaped for the dossier's tabs.
// Why: the dossier page and its tabs all show the same member; one load keeps them in step. Every read is a plain
// select; RLS gives it only to those with access to Leden (tickets: the moderation ranks; archived notes: see
// Dossier.archivedNotes), so for anyone else the answers are empty.
// Use: const dossier = await loadDossier(memberId);

import type { Rank } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import type { TicketRow } from '../TicketRows';

type WarnColour = Database['public']['Enums']['warn_colour'];
export type LinkKind = Database['public']['Enums']['link_kind'];

// A member as a name: the name they chose in the dashboard, or else their Discord name.
type NamedRow = {
	display_name: string | null;
	discord_name: string;
};

export type DossierMember = {
	id: number;
	discordId: string;
	name: string;
	handle: string;
	avatarUrl?: string;
	rank: Rank;
	isInServer: boolean;
	// When they joined the Discord server, or else when the dashboard first knew them.
	memberSince: Date;
	lastSeenAt: string | null;
	// Whether this is the dossier of whoever looks at it. Nobody warns, bans or revokes a warn of themselves (the
	// database refuses it), so the page offers none of those buttons here.
	isViewer: boolean;
};

export type DossierWarn = {
	id: number;
	colour: WarnColour;
	reason: string;
	createdAt: string;
	countsUntil: string;
	// Whether this is a red warn that two yellow ones became.
	isCombined: boolean;
	// For a yellow warn that became part of a red one: that red one, or null. It no longer counts on its own.
	mergedInto: number | null;
	revokedAt: string | null;
	revokeReason: string | null;
	givenBy?: string;
	ticketNumber?: string;
};

export type DossierBan = {
	id: number;
	reason: string;
	createdAt: string;
	liftedAt: string | null;
	// Whether Amelia bans them in Discord too, not only in the dashboard.
	isAlsoInDiscord: boolean;
	bannedBy?: string;
	ticketNumber?: string;
};

export type DossierNote = {
	id: number;
	body: string;
	createdAt: string;
	writtenBy?: string;
	// The member who wrote it, to tell a viewer's own notes apart.
	writerId?: number;
	// When the note was removed by archiving it, and by whom; only an archived note has them.
	archivedAt?: string;
	archivedBy?: string;
};

// The other member of a koppeling, seen from this dossier.
export type LinkedMember = {
	id: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	isInServer: boolean;
};

export type DossierLink = {
	id: number;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	createdAt: string;
	addedBy?: string;
	ticketNumber?: string;
};

export type DossierTicket = TicketRow & {
	messageCount: number;
};

export type Dossier = {
	member: DossierMember;
	warns: DossierWarn[];
	bans: DossierBan[];
	// The notes that are not removed.
	notes: DossierNote[];
	// The notes someone removed by archiving them. The database gives them only to a head yakuza, the oyabun and a web
	// developer (with access to Leden), the three who delete notes for real; for anyone else this list is empty.
	archivedNotes: DossierNote[];
	// Who is looking: their member id, and whether they are one of the three who delete notes for real (see
	// archivedNotes). Only for the words and buttons of the notes tab; the database decides what removing does.
	viewer: {
		id?: number;
		canDeleteNotes: boolean;
	};
	links: DossierLink[];
	tickets: DossierTicket[];
};

const getDisplayName = (row: NamedRow | null): string | undefined => (row ? row.display_name ?? row.discord_name : undefined);

const LINKED_MEMBER_COLUMNS = 'id, display_name, discord_name, discord_handle, discord_avatar_url, in_server';

// The ranks that, besides a web developer, delete notes for real, as private.can_delete_notes() in the database does.
const NOTE_DELETING_RANKS: Rank[] = ['head_yakuza', 'oyabun'];

// Loads the dossier of one member, or undefined when there is no such member (or the viewer may not see them).
export const loadDossier = async (memberId: number): Promise<Dossier | undefined> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();
	const { data: row, error: memberError } = await supabase
		.from('members')
		.select('id, auth_user_id, discord_id, display_name, discord_name, discord_handle, discord_avatar_url, rank, in_server, joined_at, created_at, last_seen_at')
		.eq('id', memberId)
		.maybeSingle();

	if (memberError) {
		throw memberError;
	}

	if (!row) {
		return undefined;
	}

	const [warnsResult, bansResult, notesResult, linksResult, ticketsResult, viewerResult] = await Promise.all([
		supabase
			.from('warns')
			.select('id, colour, reason, created_at, counts_until, is_combined, merged_into, revoked_at, revoke_reason, giver:members!warns_given_by_fkey(display_name, discord_name), ticket:tickets(number)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false }),
		supabase
			.from('bans')
			.select('id, reason, created_at, lifted_at, also_in_discord, banner:members!bans_banned_by_fkey(display_name, discord_name), ticket:tickets(number)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false }),
		supabase
			.from('member_notes')
			.select('id, body, created_at, written_by, archived_at, writer:members!member_notes_written_by_fkey(display_name, discord_name), archiver:members!member_notes_archived_by_fkey(display_name, discord_name)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false }),
		supabase
			.from('member_links')
			.select(`id, kind, note, created_at, member_id, first:members!member_links_member_id_fkey(${LINKED_MEMBER_COLUMNS}), second:members!member_links_other_member_id_fkey(${LINKED_MEMBER_COLUMNS}), adder:members!member_links_added_by_fkey(display_name, discord_name), ticket:tickets(number)`)
			// A koppeling stands at both members, so it is found from either side.
			.or(`member_id.eq.${memberId},other_member_id.eq.${memberId}`)
			.order('created_at', { ascending: false }),
		supabase
			.from('ticket_participants')
			.select('ticket:tickets(id, number, subject, closed_at, closed_by_name, closed_by_discord_id, message_count, ticket_participants(discord_id, name, avatar_url))')
			.eq('discord_id', row.discord_id),
		// The viewer's own row and roles, which they always read.
		supabase
			.from('members')
			.select('id, rank, member_internal_roles!member_internal_roles_member_id_fkey(internal_role)')
			.eq('auth_user_id', session?.user.id ?? '')
			.maybeSingle(),
	]);

	for (const result of [warnsResult, bansResult, notesResult, linksResult, ticketsResult, viewerResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	const viewer = viewerResult.data;
	const allNotes: DossierNote[] = (notesResult.data ?? []).map((note) => ({
		id: note.id,
		body: note.body,
		createdAt: note.created_at,
		writtenBy: getDisplayName(note.writer),
		writerId: note.written_by ?? undefined,
		archivedAt: note.archived_at ?? undefined,
		archivedBy: getDisplayName(note.archiver),
	}));

	const links: DossierLink[] = [];

	for (const link of linksResult.data ?? []) {
		const other = link.member_id === memberId ? link.second : link.first;

		if (!other) {
			continue;
		}

		links.push({
			id: link.id,
			other: {
				id: other.id,
				name: getDisplayName(other) ?? '',
				handle: `@${other.discord_handle}`,
				avatarUrl: other.discord_avatar_url ?? undefined,
				isInServer: other.in_server,
			},
			kind: link.kind,
			note: link.note,
			createdAt: link.created_at,
			addedBy: getDisplayName(link.adder),
			ticketNumber: link.ticket?.number,
		});
	}

	const tickets: DossierTicket[] = [];

	for (const participation of ticketsResult.data ?? []) {
		const { ticket } = participation;

		if (!ticket) {
			continue;
		}

		const closer = ticket.ticket_participants.find((person) => person.discord_id === ticket.closed_by_discord_id);

		tickets.push({
			id: ticket.id,
			number: ticket.number,
			subject: ticket.subject,
			closedAt: ticket.closed_at,
			closedByName: ticket.closed_by_name ?? undefined,
			closedByAvatarUrl: closer?.avatar_url ?? undefined,
			messageCount: ticket.message_count ?? 0,
			people: ticket.ticket_participants.map((person) => ({
				name: person.name,
				avatarUrl: person.avatar_url ?? undefined,
			})),
		});
	}

	return {
		member: {
			id: row.id,
			discordId: row.discord_id,
			name: row.display_name ?? row.discord_name,
			handle: `@${row.discord_handle}`,
			avatarUrl: row.discord_avatar_url ?? undefined,
			rank: row.rank,
			isInServer: row.in_server,
			memberSince: new Date(row.joined_at ?? row.created_at),
			lastSeenAt: row.last_seen_at,
			isViewer: row.auth_user_id !== null && row.auth_user_id === session?.user.id,
		},
		warns: (warnsResult.data ?? []).map((warn) => ({
			id: warn.id,
			colour: warn.colour,
			reason: warn.reason,
			createdAt: warn.created_at,
			countsUntil: warn.counts_until,
			isCombined: warn.is_combined,
			mergedInto: warn.merged_into,
			revokedAt: warn.revoked_at,
			revokeReason: warn.revoke_reason,
			givenBy: getDisplayName(warn.giver),
			ticketNumber: warn.ticket?.number,
		})),
		bans: (bansResult.data ?? []).map((ban) => ({
			id: ban.id,
			reason: ban.reason,
			createdAt: ban.created_at,
			liftedAt: ban.lifted_at,
			isAlsoInDiscord: ban.also_in_discord,
			bannedBy: getDisplayName(ban.banner),
			ticketNumber: ban.ticket?.number,
		})),
		notes: allNotes.filter((note) => note.archivedAt === undefined),
		archivedNotes: allNotes.filter((note) => note.archivedAt !== undefined),
		viewer: {
			id: viewer?.id,
			canDeleteNotes: viewer !== null && (NOTE_DELETING_RANKS.includes(viewer.rank) || viewer.member_internal_roles.some((held) => held.internal_role === 'web_developer')),
		},
		links,
		tickets: tickets.toSorted((first, second) => second.closedAt.localeCompare(first.closedAt)),
	};
};
