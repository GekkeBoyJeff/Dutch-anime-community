'use client';

// 'use client' makes this component also run in the browser: Base UI keeps whether the viewer is open in React state.

import { Dialog } from '@base-ui/react/dialog';
import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';

import { useShare } from '@/hooks/useShare';
import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type PhotoViewerProps = {
	// Whether the viewer is open. The parent keeps track of it.
	open: boolean;
	// Called with the new state every time it opens or closes (Escape, a click beside the panel, the cross).
	onOpenChange: (open: boolean) => void;
	// What the photos are of, over the grid and under one photo on a phone: "Zo ziet de stand eruit.". May contain a
	// little HTML, as a block's title does.
	title: string;
	// The photos, in order.
	items: MediaProps[];
	// The photo that shows large, counted from 0. Defaults to none: all of them in the grid.
	value?: number;
	// Called with the photo to show large, or with none for "Alle foto’s".
	onValueChange: (value?: number) => void;
};

// How far a finger moves sideways before it counts as a swipe to the next or the previous photo, in pixels.
const SWIPE_DISTANCE = 40;

// One photo large: the width of a phone, or most of the panel from the tablet up.
const PHOTO_SIZE: MediaSize = {
	default: 400,
	tablet: 1000,
	desktop: 1440,
};

// A photo in the grid: two side by side on a phone, four from the tablet up; square on a phone, wide from the tablet.
const GRID_SIZE: MediaSize = {
	default: 200,
	tablet: 240,
	desktop: 320,
};
const GRID_RATIO: Responsive<MediaRatio> = {
	default: '1by1',
	tablet: '16by10',
};

/**
 * PhotoViewer is a white panel over the darkened page with a set of photos: all of them in a grid ("24 foto’s" and
 * what they are of), or one large, whole and never cropped, with "Alle foto’s", "3 van 24", Delen, the cross and an
 * arrow on each side. The arrow keys and a swipe go to the next or the previous photo; Escape or the cross closes it.
 * On a phone the panel comes up from the bottom, and one photo has the title and "Veeg voor de volgende" under it.
 */
const PhotoViewer = ({
	open,
	onOpenChange,
	title,
	items,
	value,
	onValueChange,
}: PhotoViewerProps) => {
	const { isCopied, share } = useShare();
	// Where the finger or the pointer went down on the photo, to tell a swipe from a tap.
	const swipeStart = useRef<number>(undefined);
	const photo = value === undefined ? undefined : items[value];

	const showPhoto = (index: number) => {
		if (index >= 0 && index < items.length) {
			onValueChange(index);
		}
	};

	const handleKeyDown = (event: KeyboardEvent) => {
		if (value === undefined) {
			return;
		}

		if (event.key === 'ArrowLeft') {
			showPhoto(value - 1);
		}

		if (event.key === 'ArrowRight') {
			showPhoto(value + 1);
		}
	};

	const handlePointerUp = (event: PointerEvent) => {
		if (swipeStart.current === undefined || value === undefined) {
			return;
		}

		const distance = event.clientX - swipeStart.current;

		swipeStart.current = undefined;

		if (distance <= -SWIPE_DISTANCE) {
			showPhoto(value + 1);
		}

		if (distance >= SWIPE_DISTANCE) {
			showPhoto(value - 1);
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
					className={classNames('photo-viewer', photo && 'is-one-photo')}
					data-colorset="white"
					onKeyDown={handleKeyDown}
				>
					<div className="photo-viewer-top">
						{photo && value !== undefined ? (
							<div className="photo-viewer-back">
								<Button
									variant="secondary"
									size="small"
									value="Alle foto’s"
									icon="arrow-left"
									iconPosition="start"
									onClick={() => onValueChange(undefined)}
								/>
								<Dialog.Title render={<p className="body is-small photo-viewer-position" />}>
									{`${value + 1} van ${items.length}`}
								</Dialog.Title>
							</div>
						) : (
							<div className="photo-viewer-heading">
								<p className="body is-caption photo-viewer-total">{`${items.length} foto’s`}</p>
								<Dialog.Title
									render={(
										<Title
											value={title}
											size={4}
											element="h2"
										/>
									)}
								/>
							</div>
						)}
						<div className="photo-viewer-actions">
							{photo && (
								<Button
									variant="secondary"
									size="small"
									icon={isCopied ? 'check' : 'share'}
									ariaLabel="Delen"
									onClick={() => share(document.title)}
								/>
							)}
							<Dialog.Close
								render={(
									<Button
										variant="secondary"
										size="small"
										icon="close"
										ariaLabel="Sluiten"
									/>
								)}
							/>
						</div>
					</div>

					{photo && value !== undefined ? (
						<>
							<div
								className="photo-viewer-stage"
								onPointerDown={(event) => {
									swipeStart.current = event.clientX;
								}}
								onPointerUp={handlePointerUp}
							>
								<Button
									variant="secondary"
									icon="chevron-left"
									ariaLabel="Vorige foto"
									disabled={value === 0}
									onClick={() => showPhoto(value - 1)}
								/>
								<Media
									{...photo}
									variant="plain"
									mode="fit"
									size={PHOTO_SIZE}
								/>
								<Button
									variant="secondary"
									icon="chevron-right"
									ariaLabel="Volgende foto"
									disabled={value === items.length - 1}
									onClick={() => showPhoto(value + 1)}
								/>
							</div>
							<div className="photo-viewer-caption">
								<Title
									value={title}
									size={4}
									element="p"
								/>
								<p className="body is-caption photo-viewer-hint">Veeg voor de volgende</p>
							</div>
						</>
					) : (
						<div className="photo-viewer-grid">
							<Columns>
								{items.map((item, index) => (
									<Column
										// The photos have no id of their own and never change order.
										key={index}
										span={{
											default: 6,
											tablet: 3,
										}}
									>
										<Interactive
											ariaLabel={`Foto ${index + 1} bekijken`}
											onClick={() => onValueChange(index)}
										>
											<Media
												{...item}
												size={GRID_SIZE}
												ratio={GRID_RATIO}
											/>
										</Interactive>
									</Column>
								))}
							</Columns>
						</div>
					)}

					<span role="status">
						{isCopied && <VisuallyHidden value="Link gekopieerd" />}
					</span>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default PhotoViewer;
