// What: an edition's name without its convention's in front: "Zomer 2027" for the edition "Dutch Comic Con Zomer 2027"
// of Dutch Comic Con. An edition named otherwise keeps its whole name.
// Why: a convention's page and the dashboard search name an edition beside its convention, whose name already stands
// there, and should name it the same way.
// Use: getEditionName(event.name, convention.name)

export const getEditionName = (eventName: string, conventionName: string): string => {
	const rest = eventName.slice(conventionName.length).trim();
	const isNamedAfterConvention = eventName.toLowerCase().startsWith(conventionName.toLowerCase());

	return isNamedAfterConvention && rest ? rest : eventName;
};
