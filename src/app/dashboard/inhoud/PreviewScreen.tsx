'use client';

// 'use client' makes this component also run in the browser: it listens for Escape.

import { useEffect } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';

import type { PreviewDevice } from './SitePreview';
import SitePreview, { DEVICE_SIZES } from './SitePreview';

// "Voorbeeld": a post or a survey as it will be on the site, over the whole screen, before anything is live: on a
// computer, a tablet and a phone side by side, so all three can be checked at once. A bar on top says so and leads back
// to the editor or on to the next step. A narrow window has no room for three, and shows the phone only.

type PreviewScreenProps = {
	// The preview page of the site: /voorbeeld/?post=<id> for a post, /e/?id=<id> for a survey.
	src: string;
	// The name of the post or survey, for the frames' titles.
	title: string;
	// The next step beside "Terug naar bewerken" ("Ter goedkeuring", "Publiceren"). Defaults to none.
	action?: ButtonProps;
	// Called by "Terug naar bewerken" and by Escape.
	onClose: () => void;
};

// The three screens, left to right, with their names.
const SCREENS: { device: PreviewDevice; label: string }[] = [
	{
		device: 'computer',
		label: 'Computer',
	},
	{
		device: 'tablet',
		label: 'Tablet',
	},
	{
		device: 'phone',
		label: 'Telefoon',
	},
];

const PreviewScreen = ({
	src,
	title,
	action,
	onClose,
}: PreviewScreenProps) => {
	useEffect(() => {
		const handleKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				onClose();
			}
		};

		window.addEventListener('keydown', handleKey);

		return () => window.removeEventListener('keydown', handleKey);
	}, [onClose]);

	return (
		<div
			className="preview-screen"
			role="dialog"
			aria-modal="true"
			aria-label={`Voorbeeld van ${title}`}
			data-colorset="secondary"
		>
			<div
				className="preview-screen-bar"
				data-colorset="white"
			>
				<Tag
					value="Voorbeeld · nog niet live"
					tone="yellow"
					isPill
				/>
				<div className="preview-screen-actions">
					<Button
						variant="outline"
						size="small"
						value="Terug naar bewerken"
						icon="arrow-left"
						iconPosition="end"
						onClick={onClose}
					/>
					{action && (
						<Button
							size="small"
							{...action}
						/>
					)}
				</div>
			</div>
			<div className="preview-screen-screens">
				{SCREENS.map((screen) => (
					<div
						key={screen.device}
						className={classNames('preview-screen-screen', `is-${screen.device}`)}
						// Each screen takes a share of the width as large as its real width, so all three are shrunk alike and their
						// text is one size; the share follows the device, which no class can know.
						style={{ flexGrow: DEVICE_SIZES[screen.device].width }}
					>
						<p className="body is-small preview-screen-label">{screen.label}</p>
						<SitePreview
							src={src}
							device={screen.device}
							title={`Voorbeeld van ${title} op een ${screen.label.toLowerCase()}`}
							className="preview-screen-frame"
						/>
					</div>
				))}
			</div>
		</div>
	);
};

export default PreviewScreen;
