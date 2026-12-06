'use client';

// VideoLightbox is a full-screen overlay that plays one video file. Open it from a play button and close it with
// Escape, the backdrop or the close button.

// 'use client' makes this component also run in the browser: Base UI keeps whether the lightbox is open in React state.

import { Dialog } from '@base-ui/react/dialog';

import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type VideoLightboxProps = {
	// Whether the lightbox is open. The parent keeps track of it.
	open: boolean;
	// Called with the new state every time it opens or closes (Escape, a click on the backdrop, the close button).
	onOpenChange: (open: boolean) => void;
	// The address of the video file.
	src?: string;
	// A picture behind the video, shown until the video's first frame is there. Defaults to none.
	poster?: string;
	// The video's title, read out by screen readers.
	title?: string;
	// Extra class names on the panel, for the consumer's own styling.
	className?: string;
};

// Base UI's Dialog keeps focus inside the overlay and gives it the title below, so a screen reader knows what opened.
const VideoLightbox = ({
	open,
	onOpenChange,
	src,
	poster,
	title,
	className,
}: VideoLightboxProps) => {
	return (
		<Dialog.Root
			open={open}
			onOpenChange={onOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Backdrop className="video-lightbox-backdrop" />

				<Dialog.Popup className={classNames('video-lightbox', className)}>
					<Dialog.Title render={<VisuallyHidden value={title || 'Video'} />} />

					<Dialog.Close
						render={(
							<Interactive
								icon="close"
								value="Sluiten"
							/>
						)}
					/>

					<div className="video-lightbox-frame">
						{poster && (
							<Media
								src={poster}
								ratio="16by9"
								size={1024}
								className="video-lightbox-poster"
							/>
						)}
						{src && (
							<Media
								type="video"
								src={src}
								alt={title}
								ratio="16by9"
								size={1024}
							/>
						)}
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default VideoLightbox;
