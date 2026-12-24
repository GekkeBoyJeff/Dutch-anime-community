// What: typed text as a list of its lines, without empty lines and without spaces around them.
// Why: the mail addresses of a convention are typed one per line (ConventionMail), and saved without the empty ones.
// Use: splitLines(typed)

export const splitLines = (typed: string): string[] => typed
	.split('\n')
	.map((line) => line.trim())
	.filter((line) => line !== '');
