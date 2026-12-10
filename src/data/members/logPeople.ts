// What: loads the members that steps of the audit log mention (who did it, who it is about, the other member of a link),
// each with the name the log shows: "Name Surname (@name_surname)", or the name a deleted account has ("Verwijderd lid")
// with its Discord ID after it. getLogPerson finds the member of an id in a step, or "Verwijderd lid" when there is none;
// AMELIA is who did an unban.
// Why: "Leden › Logboek" and "Beheer › Logboek" name people the same way. Deleting an account wipes the member's name and
// username but keeps their Discord ID, as the deletion promises ("Het staat dan alleen op je Discord-ID"), so that ID is
// what the log can still show of them.
// Use: const people = await loadLogPeople(steps); const subject = getLogPerson(people, step.subject_member_id).name;

import { getSupabase } from '@/data/supabase';
import { getDetailText } from '@/lib/access/getDetailText';

// A step of the audit log, as far as it names members.
type LogStepMembers = {
	actor_member_id: number | null;
	subject_member_id: number | null;
	details: unknown;
};

// A member row, as far as the log names it.
type LogMember = {
	display_name: string | null;
	discord_name: string;
	discord_handle: string;
	discord_id: string;
	deleted_at: string | null;
};

// A member as the log shows them.
export type LogPerson = {
	// "Name Surname (@name_surname)", "@name_surname" when the name is the username itself, or
	// "Verwijderd lid · 123456789012345678" for a deleted account.
	name: string;
	// Their Discord photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
};

// An unban comes from Amelia, after the unban server, so she is the one who did it. She has no photo here: without
// one, the avatar shows her.
export const AMELIA: LogPerson = { name: 'Amelia' };

// A member the log cannot find: a step without one, or an id the loaded people do not hold.
const DELETED_MEMBER: LogPerson = { name: 'Verwijderd lid' };

// The name of a member in the log: the name the row has, with the username after it, or the Discord ID after it when
// the account was deleted.
const buildLogName = (member: LogMember): string => {
	const name = member.display_name ?? member.discord_name;

	// delete_my_account marks the row and keeps only the Discord ID of the person.
	if (member.deleted_at !== null) {
		return `${name} · ${member.discord_id}`;
	}

	if (name === member.discord_handle) {
		return `@${member.discord_handle}`;
	}

	return `${name} (@${member.discord_handle})`;
};

export const loadLogPeople = async (steps: LogStepMembers[]): Promise<Map<number, LogPerson>> => {
	const ids = new Set<number>();

	for (const step of steps) {
		for (const id of [step.actor_member_id, step.subject_member_id, Number(getDetailText(step.details, 'other_member_id'))]) {
			if (id) {
				ids.add(id);
			}
		}
	}

	const { data: members, error } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, discord_handle, discord_id, discord_avatar_url, deleted_at')
		.in('id', [...ids]);

	if (error) {
		throw error;
	}

	return new Map(members.map((member) => [member.id, {
		name: buildLogName(member),
		avatarUrl: member.discord_avatar_url ?? undefined,
	}]));
};

// The member of an id in a step, as the log shows them, or "Verwijderd lid" when there is none to find.
export const getLogPerson = (people: Map<number, LogPerson>, id: number | null): LogPerson => {
	if (id === null) {
		return DELETED_MEMBER;
	}

	return people.get(id) ?? DELETED_MEMBER;
};
