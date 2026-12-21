'use client';

// PhotoRow is a heading with three photos in a row under it, tall on a phone, and with more photos a button "Alle 24
// foto’s" beside the heading. A photo and the button open the viewer (PhotoViewer), which shows them all.

// 'use client' makes this component also run in the browser: which photo the viewer shows is React state.

import { useState } from 'react';

import type { Responsive } from '@/lib/responsive';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import type { TitleProps } from '@/materials/basics/Title/Title';
import PhotoViewer from '@/materials/components/PhotoViewer/PhotoViewer';

export type PhotoRowProps = {
	// The heading above the photos: its words ('Foto’s'), and how big it looks and which heading it is. Defaults to size
	// 3, as an <h2>.
	title: TitleProps;
	// The photos, in order. Three show; the viewer shows all of them.
	items: MediaProps[];
	// The button beside the heading when there are more than three photos, which opens the viewer. Defaults to 'Alle 24
	// foto’s' as text with an arrow.
	action?: ButtonProps;
};

// How many photos stand in the row; the rest are in the viewer.
const SHOWN = 3;

// The widest a photo is drawn per screen width: a third of the column of text it stands in.
const SIZE: MediaSize = {
	default: 240,
	tablet: 400,
	desktop: 264,
};
const RATIO: Responsive<MediaRatio> = {
	default: '4by5',
	tablet: '16by10',
};

const PhotoRow = ({
	title,
	items,
	action,
}: PhotoRowProps) => {
	const [shownPhoto, setShownPhoto] = useState<number>();

	// The viewer closes by Escape, the backdrop or its close button; it opens through a photo or the button.
	const handleOpenChange = (open: boolean) => {
		if (!open) {
			setShownPhoto(undefined);
		}
	};

	return (
		<div className="photo-row">
			<div className="photo-row-head">
				<Title
					size={3}
					element="h2"
					{...title}
				/>
				{items.length > SHOWN && (
					<Button
						value={`Alle ${items.length} foto’s`}
						variant="text-strong"
						icon="arrow-right"
						{...action}
						onClick={() => setShownPhoto(0)}
					/>
				)}
			</div>

			<Columns>
				{items.slice(0, SHOWN).map((photo, index) => (
					<Column
						// The photos have no id of their own and never change order.
						key={index}
						span={4}
					>
						<Interactive
							ariaLabel={`Foto ${index + 1} bekijken`}
							onClick={() => setShownPhoto(index)}
						>
							<Media
								{...photo}
								size={SIZE}
								ratio={RATIO}
							/>
						</Interactive>
					</Column>
				))}
			</Columns>

			<PhotoViewer
				open={shownPhoto !== undefined}
				onOpenChange={handleOpenChange}
				items={items}
				value={shownPhoto ?? 0}
				onValueChange={setShownPhoto}
			/>
		</div>
	);
};

export default PhotoRow;
