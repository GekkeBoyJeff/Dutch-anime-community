// What: Monday 00:00 of the week that `now` falls in, in the browser's time (Dutch time for the members).
// Why: the count of this week's tickets in the menu, "Deze week" on Tickets and the tickets on Start all start the week
// at the same moment.
// Use: const weekStart = getStartOfWeek(new Date());
export const getStartOfWeek = (now: Date): Date => {
	// getDay() counts from Sunday (0), so this turns Monday into 0 and Sunday into 6.
	const daysSinceMonday = (now.getDay() + 6) % 7;

	return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday);
};
