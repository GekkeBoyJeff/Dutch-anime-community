// What: how often a convention comes back, in words: "Elk jaar" for once a year, "2 keer per jaar" for more.
// Why: a convention's header and the choice "Hoe vaak" in its dialog write it the same way.
// Use: formatEditionsPerYear(convention.editions_per_year)

export const formatEditionsPerYear = (count: number): string => (count === 1 ? 'Elk jaar' : `${count} keer per jaar`);
