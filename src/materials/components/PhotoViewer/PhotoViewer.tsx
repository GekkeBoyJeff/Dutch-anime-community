'use client';

// PhotoViewer is a full-screen overlay that shows a set of photos one at a time, whole, with the previous and the next
// one beside it and how far you are ("3 / 24"). The arrow keys go through them; Escape, the backdrop or the close
// button closes it.

// 'use client' makes this component also run in the browser: Base UI keeps whether the viewer is open in React state.

import { Dialog } from '@base-ui/react/dialog';
import type { KeyboardEvent } from 'react';

import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type PhotoViewerProps = {
	// Whether the viewer is open. The parent keeps track of it.
	open: boolean;
	// Called with the new state every time it opens or closes (Escape, a click on the backdrop, the close button).
	onOpenChange: (open: boolean) => void;
	// The photos, in order.
	items: MediaProps[];
	// Which photo shows, counted from 0.
	value: number;
	// Called with the photo to show, by the buttons and the arrow keys.
	onValueChange: (value: number) => void;
};

// Base UI's Dialog keeps focus inside the overlay and gives it the title below, so a screen reader knows what opened.
const PhotoViewer = ({
	open,
	onOpenChange,
	items,
	value,
	onValueChange,
}: PhotoViewerProps) => {
	const photo = items[value];
	const hasPrevious = value > 0;
	const hasNext = value < items.length - 1;
	const position = `${value + 1} / ${items.length}`;

	const handleKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'ArrowLeft' && hasPrevious) {
			onValueChange(value - 1);
		}

		if (event.key === 'ArrowRight' && hasNext) {
			onValueChange(value + 1);
		}
	};

	return (
		<Dialog.Root
			open={open}
			onOpenChange={onOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Backdrop className="photo-viewer-backdrop" />

				<Dialog.Popup
					className="photo-viewer"
					onKeyDown={handleKeyDown}
				>
					<Dialog.Title render={<VisuallyHidden value={`Foto ${value + 1} van ${items.length}`} />} />

					<Dialog.Close
						render={(
							<Interactive
								icon="close"
								value="Sluiten"
							/>
						)}
					/>

					{photo && (
						<Media
							{...photo}
							mode="fit"
							size={1440}
						/>
					)}

					<div className="photo-viewer-bar">
						<Button
							variant="outline-on-photo"
							icon="chevron-left"
							ariaLabel="Vorige foto"
							disabled={!hasPrevious}
							onClick={() => onValueChange(value - 1)}
						/>
						<p className="body is-small photo-viewer-position">{position}</p>
						<Button
							variant="outline-on-photo"
							icon="chevron-right"
							ariaLabel="Volgende foto"
							disabled={!hasNext}
							onClick={() => onValueChange(value + 1)}
						/>
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default PhotoViewer;
