// What: a text with a capital at its start ("de event manager" → "De event manager"), and without one.
// Why: a name, a list or a word from the middle of a sentence sometimes starts a title, a label or a choice, and a text
// that starts with a capital sometimes goes on in the middle of one.
// Use: capitalize(noun), uncapitalize(reason). A date that starts a line is formatDateTitle, and where such a date has an
// element of its own, its stylesheet makes the capital (::first-letter).

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const uncapitalize = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);
