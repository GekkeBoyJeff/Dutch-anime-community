// HintPictures is a hint's pictures shown one at a time: its own picture first, and when there are more (from the
// anime's wiki), ‹ and › to show another when one is not clear. The parent gives it a key per hint, so it starts at the
// first picture for every new hint.

import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';

export type HintPicturesProps = {
	// The addresses of the pictures, the hint's own first.
	items: string[];
	// What the pictures show, for screen readers.
	alt: string;
	// The widest a picture is drawn.
	size: MediaSize;
};

const HintPictures = ({
	items,
	alt,
	size,
}: HintPicturesProps) => {
	const [index, setIndex] = useState(0);
	const url = items[index];

	if (!url) {
		return null;
	}

	// A picture can be upright or wide and the frame is fixed: the whole picture shows, in the middle, so no face is cut
	// to its eyes.
	return (
		<div className="hint-pictures">
			<Media
				key={url}
				src={url}
				alt={alt}
				size={size}
				mode="fit"
				crop="50% 50%"
			/>
			{items.length > 1 && (
				<div className="hint-pictures-controls">
					<Button
						variant="secondary"
						size="small"
						icon="chevron-left"
						ariaLabel="Vorige afbeelding"
						disabled={index === 0}
						onClick={() => setIndex(index - 1)}
					/>
					<span className="body is-small hint-pictures-count">
						{index + 1} / {items.length}
					</span>
					<Button
						variant="secondary"
						size="small"
						icon="chevron-right"
						ariaLabel="Volgende afbeelding"
						disabled={index === items.length - 1}
						onClick={() => setIndex(index + 1)}
					/>
				</div>
			)}
		</div>
	);
};

export default HintPictures;
