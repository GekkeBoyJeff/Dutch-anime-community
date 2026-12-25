// What: turns a title into a part of an address or a file name: lower case, no accents, words joined by hyphens
// ("Cosplay op de stand" → "cosplay-op-de-stand").
// Why: "Inhoud" suggests a page's address and a post's address from their title, and the downloads of a survey's
// answers and of a Pictionary drawing are named the same way.
// Use: const slug = makeAddressPart(post.title);

export const makeAddressPart = (title: string): string => title
	.normalize('NFD')
	.replace(/[̀-ͯ]/g, '')
	.toLowerCase()
	.replace(/[^a-z0-9]+/g, '-')
	.replace(/^-+|-+$/g, '')
	.slice(0, 80);
