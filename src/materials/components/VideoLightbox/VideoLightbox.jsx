'use client';

// 'use client' makes this component also run in the browser: Base UI keeps whether the lightbox is open in React state.

import { Dialog } from '@base-ui/react/dialog';

import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

/**
 * VideoLightbox is a full-screen overlay that plays one video file. Open it from a play button and close it with
 * Escape, the backdrop or the close button.
 *
 * Base UI's Dialog keeps focus inside the overlay and gives it the title below, so a screen reader knows what opened.
 */
const VideoLightbox = ({
	open,
	onOpenChange,
	src,
	poster,
	title,
}) => {
	return (
		<Dialog.Root
			open={open}
			onOpenChange={onOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Backdrop className="video-lightbox-backdrop" />

				<Dialog.Popup className="video-lightbox">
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
