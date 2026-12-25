// What: "Delen": opens the phone's or browser's own share sheet (the Web Share API) with the page's address; a browser
// without one (most desktop browsers) gets the address on its clipboard, and isCopied says so for a moment.
// Why: a post and the photo viewer share the page the same way.
// Use: const { isCopied, share } = useShare(); <Button icon="share" onClick={() => share(post.title)} />

import { useCopied } from '@/hooks/useCopied';

export const useShare = () => {
	const { isCopied, copy } = useCopied();

	const share = async (title: string) => {
		if (!navigator.share) {
			await copy(window.location.href);

			return;
		}

		try {
			await navigator.share({
				title,
				url: window.location.href,
			});
		} catch {
			// Closing the share sheet without choosing anything rejects; nothing to do then.
		}
	};

	return {
		isCopied,
		copy,
		share,
	};
};
