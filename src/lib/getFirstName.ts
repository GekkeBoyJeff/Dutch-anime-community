// What: the first word of a member's name.
// Why: the dashboard calls people by their first name in a sentence ("Eva kijkt ernaar", "Betaald aan Kiwi").
// Use: getFirstName(person.name)

export const getFirstName = (name: string): string => name.split(' ')[0] ?? name;
