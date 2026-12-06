'use client';

import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';

// Real pictures of a hint, one at a time, with ‹ and › to show another when one is not clear. The parent gives it a
// key per hint, so it starts at the first picture for every new hint.

export type WikiPicturesProps = {
	// The addresses of the pictures, the best first.
	items: string[];
	// What the pictures show, for screen readers: the hint in Dutch.
	alt: string;
	// The widest a picture is drawn.
	size: MediaSize;
};

const WikiPictures = ({
	items,
	alt,
	size,
}: WikiPicturesProps) => {
	const [index, setIndex] = useState(0);
	const url = items[index];

	if (!url) {
		return null;
	}

	return (
		<div className="wiki-pictures">
			<Media
				key={url}
				src={url}
				alt={alt}
				size={size}
				mode="fit"
			/>
			<div className="wiki-pictures-controls">
				<Button
					variant="secondary"
					size="small"
					icon="chevron-left"
					ariaLabel="Vorige afbeelding"
					disabled={index === 0}
					onClick={() => setIndex(index - 1)}
				/>
				<span className="body is-small wiki-pictures-count">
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
		</div>
	);
};

export default WikiPictures;
