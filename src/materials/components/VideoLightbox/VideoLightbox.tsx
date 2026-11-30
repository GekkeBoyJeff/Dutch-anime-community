'use client';

// VideoLightbox is a full-screen overlay that plays one video file. Open it from a play button and close it with
// Escape, the backdrop or the close button.

// 'use client' makes this component also run in the browser: whether the player is on the page is React state.

import { Dialog } from '@base-ui/react/dialog';
import { useEffect, useState } from 'react';

import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type VideoLightboxProps = {
	// Whether the lightbox is open.
	open: boolean;
	// Called when it wants to close: Escape, a click on the backdrop or the close button.
	onClose: () => void;
	// The address of the video file.
	src?: string;
	// An image shown behind a video file before it plays.
	poster?: string;
	// The video's title, read out by screen readers.
	title?: string;
	// The screen-reader name of the close button. Defaults to 'Close'.
	closeLabel?: string;
	// Extra class names on the panel, for the consumer's own styling.
	className?: string;
};

// How long the close animation takes, in milliseconds. Keep it equal to $speed in the SCSS.
const CLOSE_DELAY = 200;

// Base UI's Dialog keeps focus inside the overlay and gives it the title below, so a screen reader knows what opened.
const VideoLightbox = ({
	open,
	onClose,
	src,
	poster,
	title,
	closeLabel = 'Close',
	className,
}: VideoLightboxProps) => {
	// The player stays mounted until the close animation ends, so it does not vanish before the panel
	// has faded out.
	const [isMounted, setIsMounted] = useState(open);

	// Opening mounts the player straight away, during render, so it is there for the fade in. React allows a state update
	// during render for this: it renders again at once, before the browser paints.
	if (open && !isMounted) {
		setIsMounted(true);
	}

	useEffect(() => {
		if (open) {
			return undefined;
		}

		const timer = window.setTimeout(() => setIsMounted(false), CLOSE_DELAY);
		// Reopened before the delay ran out: React runs this cleanup first, so the player is not taken away.
		return () => window.clearTimeout(timer);
	}, [open]);

	const frameStyle = poster ? { backgroundImage: `url(${poster})` } : undefined;

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	return (
		<Dialog.Root open={open} onOpenChange={handleOpenChange}>
			<Dialog.Portal>
				<Dialog.Backdrop className="video-lightbox-backdrop" />

				<Dialog.Popup className={classNames('video-lightbox', className)}>
					<Dialog.Title render={<VisuallyHidden value={title || 'Video'} />} />

					<Dialog.Close
						render={(
							<Interactive className="video-lightbox-close" ariaLabel={closeLabel}>
								&times;
							</Interactive>
						)}
					/>

					<div className="video-lightbox-frame" style={frameStyle}>
						{isMounted && src && (
							<Media
								type="video"
								src={src}
								alt={title}
								className="video-lightbox-player"
							/>
						)}
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default VideoLightbox;
