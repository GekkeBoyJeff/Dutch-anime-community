// What: a person picked in "Staff toevoegen" as a row of the staff table: a member by their id, or someone without an
// account by their name.
// Why: a con's "Staff" tab and its plan form both add staff, and a staff row holds a member or a name, never both (a
// check constraint on the staff table).
// Use: await getSupabase().from('staff').insert(toStaffRow(eventId, person));

import type { PickedStaff } from '../_parts/AddStaffDialog';

export const toStaffRow = (eventId: number, person: PickedStaff) => ({
	event_id: eventId,
	member_id: person.memberId ?? null,
	name: person.memberId === undefined ? person.name : null,
});
