// A member's dossier: who they are, their warns, bans, notes and links, shaped for the dossier's tabs, and giving or
// revoking a warn, adding or removing a note or a link. The dossier page and its tabs all show the same member, so one
// load keeps them in step. Every read is a plain select; RLS gives it only to those with access to "Leden" (archived
// notes: see Dossier.archivedNotes), so for anyone else the answers are empty.

import type { QueryData } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Rank } from '@/data/viewer';
import { getStanding, isCounting } from '@/modules/members/lib/getStanding';
import type { Enums } from '@/types/database.types';

// Where a member stands: how many yellow and red warns count right now, and whether they are banned; getStanding
// makes it from their warns and bans.
export type Standing = {
	yellow: number;
	red: number;
	isBanned: boolean;
};

// The kind of a link between two members, as the database keeps it (the enum link_kind); LINK_KIND_LABELS
// (linkKinds.ts) gives its word.
export type LinkKind = Enums<'link_kind'>;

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
};

export type DossierWarn = {
	id: number;
	colour: Enums<'warn_colour'>;
	reason: string;
	createdAt: string;
	countsUntil: string;
	// Whether this is a red warn that two yellow ones became.
	isCombined: boolean;
	// For a yellow warn that became part of a red one: that red one, or null. It no longer counts on its own.
	mergedInto: number | null;
	revokedAt: string | null;
	revokeReason: string | null;
	// Whether it counts right now (getStanding's rule): not revoked, not merged, and before its end date.
	isCounting: boolean;
	givenBy?: string;
	// The link to the message in Discord the warn is about, when the moderator pasted one.
	messageUrl?: string;
};

type DossierBan = {
	id: number;
	reason: string;
	createdAt: string;
	liftedAt: string | null;
	// Whether Amelia bans them in Discord too, not only in the dashboard.
	isAlsoInDiscord: boolean;
	bannedBy?: string;
};

// The other member of a link, seen from this dossier.
export type LinkedMember = {
	id: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	isInServer: boolean;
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

export type DossierLink = {
	id: number;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	createdAt: string;
	addedBy?: string;
	// The link to the message in Discord the link is about, when the moderator pasted one.
	messageUrl?: string;
};

export type Dossier = {
	member: DossierMember;
	// How many yellow and red warns count right now, and whether a ban stands.
	standing: Standing;
	warns: DossierWarn[];
	bans: DossierBan[];
	// The ban that stands now. Defaults to none.
	standingBan?: DossierBan;
	// The notes that are not removed.
	notes: DossierNote[];
	// The notes someone removed by archiving them. The database gives them only to a head yakuza, the oyabun and a web
	// developer (with access to Leden), the three who delete notes for real; for anyone else this list is empty.
	archivedNotes: DossierNote[];
	links: DossierLink[];
};

const getDisplayName = (row: NamedRow | null): string | undefined => (row ? row.display_name ?? row.discord_name : undefined);

// The columns of the other member of a link, as a dossier shows them and "Met wie" finds them.
const LINKED_MEMBER_COLUMNS = 'id, display_name, discord_name, discord_handle, discord_avatar_url, in_server';

// The members as the other member of a link; "Met wie" narrows it to what was typed.
export const selectLinkedMembers = () => getSupabase().from('members').select(LINKED_MEMBER_COLUMNS);

// A member selected with LINKED_MEMBER_COLUMNS, here or inside the dossier's select of its links.
type LinkedMemberRow = QueryData<ReturnType<typeof selectLinkedMembers>>[number];

// One such member, shaped as the other member of a link.
export const toLinkedMember = (row: LinkedMemberRow): LinkedMember => ({
	id: row.id,
	name: row.display_name ?? row.discord_name,
	handle: `@${row.discord_handle}`,
	avatarUrl: row.discord_avatar_url ?? undefined,
	isInServer: row.in_server,
});

// Loads the dossier of one member, or null when there is no such member (or the viewer may not see them).
const loadDossier = async (memberId: number): Promise<Dossier | null> => {
	const supabase = getSupabase();
	const { data: row } = await supabase
		.from('members')
		.select('id, discord_id, display_name, discord_name, discord_handle, discord_avatar_url, rank, in_server, joined_at, created_at, last_seen_at')
		.eq('id', memberId)
		.maybeSingle()
		.throwOnError();

	if (!row) {
		return null;
	}

	const [warnsResult, bansResult, notesResult, linksResult] = await Promise.all([
		supabase
			.from('warns')
			.select('id, colour, reason, discord_message_url, created_at, counts_until, is_combined, merged_into, revoked_at, revoke_reason, giver:members!warns_given_by_fkey(display_name, discord_name)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false })
			.throwOnError(),
		supabase
			.from('bans')
			.select('id, reason, created_at, lifted_at, also_in_discord, banner:members!bans_banned_by_fkey(display_name, discord_name)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false })
			.throwOnError(),
		supabase
			.from('member_notes')
			.select('id, body, created_at, written_by, archived_at, writer:members!member_notes_written_by_fkey(display_name, discord_name), archiver:members!member_notes_archived_by_fkey(display_name, discord_name)')
			.eq('member_id', memberId)
			.order('created_at', { ascending: false })
			.throwOnError(),
		supabase
			.from('member_links')
			.select(`id, kind, note, discord_message_url, created_at, member_id, first:members!member_links_member_id_fkey(${LINKED_MEMBER_COLUMNS}), second:members!member_links_other_member_id_fkey(${LINKED_MEMBER_COLUMNS}), adder:members!member_links_added_by_fkey(display_name, discord_name)`)
			// A link stands at both members, so it is found from either side.
			.or(`member_id.eq.${memberId},other_member_id.eq.${memberId}`)
			.order('created_at', { ascending: false })
			.throwOnError(),
	]);

	const allNotes: DossierNote[] = notesResult.data.map((note) => ({
		id: note.id,
		body: note.body,
		createdAt: note.created_at,
		writtenBy: getDisplayName(note.writer),
		writerId: note.written_by ?? undefined,
		archivedAt: note.archived_at ?? undefined,
		archivedBy: getDisplayName(note.archiver),
	}));

	const links: DossierLink[] = [];

	for (const link of linksResult.data) {
		const other = link.member_id === memberId ? link.second : link.first;

		if (!other) {
			continue;
		}

		links.push({
			id: link.id,
			other: toLinkedMember(other),
			kind: link.kind,
			note: link.note,
			createdAt: link.created_at,
			addedBy: getDisplayName(link.adder),
			messageUrl: link.discord_message_url ?? undefined,
		});
	}

	const warnRows = warnsResult.data;
	const bans: DossierBan[] = bansResult.data.map((ban) => ({
		id: ban.id,
		reason: ban.reason,
		createdAt: ban.created_at,
		liftedAt: ban.lifted_at,
		isAlsoInDiscord: ban.also_in_discord,
		bannedBy: getDisplayName(ban.banner),
	}));
	const standingBan = bans.find((ban) => !ban.liftedAt);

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
		},
		standing: getStanding(warnRows, standingBan !== undefined),
		warns: warnRows.map((warn) => ({
			id: warn.id,
			colour: warn.colour,
			reason: warn.reason,
			createdAt: warn.created_at,
			countsUntil: warn.counts_until,
			isCombined: warn.is_combined,
			mergedInto: warn.merged_into,
			revokedAt: warn.revoked_at,
			revokeReason: warn.revoke_reason,
			isCounting: isCounting(warn),
			givenBy: getDisplayName(warn.giver),
			messageUrl: warn.discord_message_url ?? undefined,
		})),
		bans,
		standingBan,
		notes: allNotes.filter((note) => note.archivedAt === undefined),
		archivedNotes: allNotes.filter((note) => note.archivedAt !== undefined),
		links,
	};
};

// One member's dossier, or null when there is no such member. A link loads both members' dossiers again, because it
// stands at both.
export const dossierQuery = (memberId: number) => queryOptions({
	queryKey: ['members', memberId],
	queryFn: () => loadDossier(memberId),
});

// A warn as the dialog sends it: who gets it, its colour, the reason, and the link to the message in Discord it is
// about, or none.
type NewWarn = {
	member: DossierMember;
	colour: Enums<'warn_colour'>;
	reason: string;
	messageUrl?: string;
};

// Which warn to revoke, and why.
type WarnRevoke = {
	warnId: number;
	reason: string;
};

// Gives a yellow or red warn: "Warn geven" on a dossier. It returns whether a third red now counts, a reason to ban.
// give_warn() lets only those with edit access to "Leden" do it, never on themselves, and does the rest in the
// database: the count, two yellows becoming a red, the push for the member, the DM for Amelia, the log.
export const useGiveWarn = () => useSave({
	save: async (warn: NewWarn) => {
		const { data } = await getSupabase().rpc('give_warn', {
			target_member: warn.member.id,
			warn_colour: warn.colour,
			reason: warn.reason,
			discord_message_url: warn.messageUrl,
		}).throwOnError();

		return data[0]?.suggests_ban ?? false;
	},
	success: (warn) => `Warn gegeven. Amelia stuurt ${warn.member.name} een DM.`,
	failure: 'De warn is niet gegeven. Probeer het opnieuw.',
	refresh: [['members']],
});

// Revokes a warn with the reason, which goes into the log: "Intrekken" in the history of a dossier. A red that two
// yellows became gives the older yellow back. revoke_warn() too lets only those with edit access to "Leden" do it,
// never on a warn of their own.
export const useRevokeWarn = () => useSave({
	save: (revoke: WarnRevoke) => getSupabase().rpc('revoke_warn', {
		target_warn: revoke.warnId,
		reason: revoke.reason,
	}).throwOnError(),
	success: 'Warn ingetrokken.',
	failure: 'Intrekken lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});

// A note as the tab sends it: about which member, and what it says.
type NewNote = {
	memberId: number;
	body: string;
};

// Adds a note: "Notitie toevoegen" under "Notities". RLS lets only those with edit access to "Leden" add a note, always
// under their own name, which the database fills in; every save of a note lands in the log.
export const useAddNote = () => useSave({
	save: (note: NewNote) => getSupabase().from('member_notes').insert({
		member_id: note.memberId,
		body: note.body,
	}).throwOnError(),
	success: 'Notitie opgeslagen.',
	failure: 'De notitie is niet opgeslagen. Probeer het opnieuw.',
	refresh: [['members']],
});

// Removes a note through remove_member_note(), which needs edit access to "Leden" and decides whether it archives or
// deletes it: "Verwijderen" on a note. The tab only shows the matching buttons and words.
export const useRemoveNote = () => useSave({
	save: (noteId: number) => getSupabase().rpc('remove_member_note', { target_note: noteId }).throwOnError(),
	success: 'Notitie verwijderd.',
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});

// A link as the dialog sends it: from the member of the dossier to the other member, with the link to the message in
// Discord it is about, or none.
type NewLink = {
	member: DossierMember;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	messageUrl?: string;
};

// Adds a link ("Ruzie", "Zelfde persoon" …): "Koppeling toevoegen" under "Koppelingen" of a dossier. RLS lets only
// those with edit access to "Leden" add one, under their own name. A link is one row that both members' dossiers show,
// so every save of a link loads both again.
export const useAddLink = () => useSave({
	save: (link: NewLink) => getSupabase().from('member_links').insert({
		member_id: link.member.id,
		other_member_id: link.other.id,
		kind: link.kind,
		note: link.note,
		discord_message_url: link.messageUrl ?? null,
	}).throwOnError(),
	success: (link) => `De koppeling staat bij ${link.member.name} en bij ${link.other.name}.`,
	failure: 'De koppeling is niet toegevoegd. Probeer het opnieuw.',
	refresh: [['members']],
});

// Removes a link: "Weghalen" in the ⋯ menu of a link under "Koppelingen". RLS lets only those with edit access to
// "Leden" remove one.
export const useRemoveLink = () => useSave({
	save: (link: DossierLink) => getSupabase().from('member_links').delete().eq('id', link.id).throwOnError(),
	success: (link) => `De koppeling met ${link.other.name} is weggehaald.`,
	failure: 'Weghalen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
