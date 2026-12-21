'use client';

// ShareLinks is "Delen" and "Kopieer de link" beside the tag of a post, under its photo. Delen opens the phone's or
// browser's own share sheet (the Web Share API) with the post's address; a browser without one (most desktop
// browsers) gets the address on its clipboard instead. A copy turns the link's icon into a check for a moment, and a
// status line (role="status") tells a screen reader. On a phone both are only their icons.

// 'use client' makes this component also run in the browser: it handles a click and reads the page's address, which
// only exist there.
import { useCopied } from '@/hooks/useCopied';
import Button from '@/materials/basics/Button/Button';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

type ShareLinksProps = {
	// The post's title, handed to the share sheet.
	title: string;
};

const ShareLinks = ({ title }: ShareLinksProps) => {
	const { isCopied, copy } = useCopied();

	const handleCopy = () => copy(window.location.href);

	const handleShare = async () => {
		if (!navigator.share) {
			await handleCopy();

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

	return (
		<div className="article-share">
			<span className="article-share-wide">
				<Button
					variant="text-strong"
					value="Delen"
					icon="share"
					iconPosition="start"
					onClick={handleShare}
				/>
			</span>
			<span className="article-share-narrow">
				<Button
					variant="text-strong"
					icon="share"
					ariaLabel="Delen"
					onClick={handleShare}
				/>
			</span>
			<Button
				variant="text-strong"
				icon={isCopied ? 'check' : 'link'}
				ariaLabel="Kopieer de link"
				onClick={handleCopy}
			/>
			<span role="status">
				{isCopied && <VisuallyHidden value="Link gekopieerd" />}
			</span>
		</div>
	);
};

export default ShareLinks;
