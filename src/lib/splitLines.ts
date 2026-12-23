// What: typed text as a list of its lines, without empty lines and without spaces around them.
// Why: the choices of a survey question are typed one per line; the dialog checks them and the editor saves them the
// same way.
// Use: splitLines(draft.itemLines)

export const splitLines = (typed: string): string[] => typed
	.split('\n')
	.map((line) => line.trim())
	.filter((line) => line !== '');
