// What: whether two people picked for the staff of a con are the same: the same member, or without an account the same
// name.
// Why: a new edition ticks last time's staff by it, and gives whoever is on the staff again what they brought then.
// Use: staff.some((item) => isSamePerson(item, person))

export const isSamePerson = (first, second) => (
	first.memberId === undefined ? second.memberId === undefined && first.name === second.name : first.memberId === second.memberId
);
