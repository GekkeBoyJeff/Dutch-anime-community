// What: joins words into one Dutch list in a sentence: "Noor, Daan en Sem", or as a choice: "anoniem, Discord-naam of
// ingelogd".
// Why: Beheer, Start, Inhoud, Geld, the surveys and the site all name a few things in one sentence; written once, every
// list is joined the same way, with the same comma and the same word before the last.
// Use: formatList(names); formatList(ways, 'or')

const LIST_FORMATS = {
	and: new Intl.ListFormat('nl-NL', { type: 'conjunction' }),
	or: new Intl.ListFormat('nl-NL', { type: 'disjunction' }),
};

// "a, b en c" for 'and' (the default), "a, b of c" for 'or'. One word stays itself, an empty list is "".
export const formatList = (items: string[], kind: 'and' | 'or' = 'and'): string => LIST_FORMATS[kind].format(items);
