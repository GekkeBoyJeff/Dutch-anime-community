// The dashed stamp of the next con where the member can get a badge: "Volgende" above its short name and first day.
// The card "Badges" and "Jij › Badges" add its name and days under it, and its size, where they need them.
export const getNextConStamp = (next) => ({
	label: 'Volgende',
	value: next.shortName,
	text: next.firstDay,
	isUpcoming: true,
});
