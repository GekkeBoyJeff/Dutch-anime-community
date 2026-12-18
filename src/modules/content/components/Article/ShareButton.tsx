'use client';

// ShareButton is "Delen" at the bottom of a post, beside who wrote it. It opens the phone's or browser's own share
// sheet (the Web Share API) with the post's address. A browser without one (most desktop browsers) gets the address on
// its clipboard instead.

// 'use client' makes this component also run in the browser: it handles a click and reads the page's address, which
// only exist there.
import Button from '@/materials/basics/Button/Button';

type ShareButtonProps = {
	// The post's title, handed to the share sheet.
	title: string;
};

const ShareButton = ({ title }: ShareButtonProps) => {
	const handleShare = async () => {
		const url = window.location.href;

		if (navigator.share) {
			try {
				await navigator.share({
					title,
					url,
				});
			} catch {
				// Closing the share sheet without choosing anything rejects; nothing to do then.
			}

			return;
		}

		await navigator.clipboard.writeText(url);
	};

	return (
		<Button
			variant="outline"
			value="Delen"
			icon="arrow-up-right"
			onClick={handleShare}
		/>
	);
};

export default ShareButton;
