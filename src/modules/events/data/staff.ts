// The staff of a con: adding someone and taking them out. A staff row holds a member or a name, never both (a check
// constraint on the staff table); the event team changes it (RLS).

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { ConEditionStaff } from '@/modules/events/data/conEdition';
import type { Enums } from '@/types/database.types';

// Who was picked: a member (with their id) or just a name.
export type PickedStaff = {
	// The member's id; left out for someone without an account.
	memberId?: number;
	// Their name as the dashboard shows it, or the name that was typed.
	name: string;
	// The member's Discord photo, when they have one.
	avatarUrl?: string;
	// The member's rank. Defaults to none: not loaded, or someone without an account.
	rank?: Enums<'member_rank'>;
};

// A person picked in "Staff toevoegen" as a row of the staff table: a member by their id, or someone without an account
// by their name. The plan form adds staff this way too.
export const toStaffRow = (eventId: number, person: PickedStaff) => ({
	event_id: eventId,
	member_id: person.memberId ?? null,
	name: person.memberId === undefined ? person.name : null,
});

// The con, and who is added to its staff.
type StaffAddition = {
	eventId: number;
	person: PickedStaff;
};

const addStaff = async ({ eventId, person }: StaffAddition): Promise<void> => {
	await getSupabase().from('staff').insert(toStaffRow(eventId, person)).throwOnError();
};

// Adds someone to the staff: "Staff toevoegen" on a con's "Staff" tab. A member gets a notification;
// someone without an account is planned in the roster.
export const useAddStaff = () => useSave({
	save: addStaff,
	success: ({ person }) => (person.memberId === undefined
		? `${person.name} staat in de staff, zonder blokken. Plan de blokken in het rooster.`
		: `${person.name} staat in de staff. Die krijgt een melding.`),
	failure: 'Toevoegen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

const removeStaff = async (person: ConEditionStaff): Promise<void> => {
	await getSupabase().from('staff').delete().eq('id', person.id).throwOnError();
};

// Takes someone out of the staff: "Weghalen" on a con's "Staff" tab.
export const useRemoveStaff = () => useSave({
	save: removeStaff,
	success: (person) => `${person.name} staat niet meer in de staff.`,
	failure: 'Weghalen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});
