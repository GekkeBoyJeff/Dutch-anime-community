// What: a partner's site as people read it: "cosplaycollective.nl" for https://www.cosplaycollective.nl/agenda/.
// Why: a post with a partner shows their site under "Samen met …", on the site and in its editor, the same way.
// Use: formatPartnerSite(post.partner_url)

export const formatPartnerSite = (url: string): string => {
	try {
		return new URL(url).hostname.replace(/^www\./, '');
	} catch {
		return url;
	}
};
