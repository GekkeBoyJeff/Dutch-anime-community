// What: whether two people picked for the staff of a con are the same: the same member, or without an account the same
// name.
// Why: a new edition ticks last time's staff by it, and gives whoever is on the staff again what they brought then.
// Use: staff.some((item) => isSamePerson(item, person))

import type { PickedStaff } from '@/materials/dashboard/events/AddStaffDialog/AddStaffDialog';

export const isSamePerson = (first: PickedStaff, second: PickedStaff): boolean => (
	first.memberId === undefined ? second.memberId === undefined && first.name === second.name : first.memberId === second.memberId
);
