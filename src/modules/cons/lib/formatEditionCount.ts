// What: how many editions a convention has, in words: "1 editie", "9 edities".
// Why: "Cons", a convention's page, the search and "Nieuwe editie" all say it.
// Use: formatEditionCount(convention.editionCount)

export const formatEditionCount = (count: number): string => (count === 1 ? '1 editie' : `${count} edities`);
