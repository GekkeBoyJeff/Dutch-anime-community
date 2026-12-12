'use client';

// CameraScreen is the screen of a camera over the whole dashboard: on a phone and a tablet a dark screen that the
// camera's picture fills, like a phone's own camera; on a computer a light page with the camera in a panel of its own.
// On top a bar with the button that closes it, what the screen is for, a pill about it and its one other action; under
// it whatever the camera shows (a Viewfinder, its buttons, a list).

import type { ReactNode } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

export type CameraScreenProps = {
	// What the screen is for, in the bar and for a screen reader ("Foto van je bon").
	title: string;
	// Closes the screen.
	onClose: () => void;
	// A round button at the end of the bar ("Zoek op gebruikersnaam"), with its icon and its name for a screen reader.
	// Defaults to none: the bar keeps the title in the middle.
	action?: ButtonProps;
	// A pill about what the camera counts for ("Dutch Comic Con winter · 63 vandaag"): under the bar on a phone and a
	// tablet, in it on a computer. Defaults to none.
	tag?: TagProps;
	// What the screen holds under its bar.
	children: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The width of DAC's logo beside the title on a computer.
const LOGO_SIZE = 26;

// The colours follow the width: dark where the camera fills the screen, light where it has a panel of its own. The
// round buttons follow them: filled on the dark screen, outlined on the light page.
const CameraScreen = ({
	title,
	onClose,
	action,
	tag,
	children,
	className,
}: CameraScreenProps) => {
	const isFilledByCamera = useMediaQuery(BELOW_DESKTOP_QUERY);
	const buttonVariant = isFilledByCamera ? 'secondary' : 'outline';

	return (
		<div
			className={classNames('camera-screen', className)}
			data-colorset={isFilledByCamera ? 'dark' : undefined}
			role="dialog"
			aria-modal="true"
			aria-label={title}
		>
			<div
				className="camera-screen-sheet"
				data-colorset={isFilledByCamera ? undefined : 'white'}
			>
				<div className="camera-screen-bar">
					<Button
						variant={buttonVariant}
						icon="close"
						ariaLabel="Sluiten"
						onClick={onClose}
					/>
					<span className="camera-screen-name">
						<Media
							variant="plain"
							src="/media/dac-logo-cutout.svg"
							alt=""
							size={LOGO_SIZE}
							ratio="1by1"
							mode="fit"
						/>
						<Title
							value={title}
							size={4}
							element="p"
						/>
					</span>
					{tag && (
						<span className="camera-screen-tag">
							<Tag
								{...tag}
								isPill
							/>
						</span>
					)}
					{action ? (
						<Button
							variant={buttonVariant}
							{...action}
						/>
					) : <span className="camera-screen-bar-space" />}
				</div>

				{children}
			</div>
		</div>
	);
};

export default CameraScreen;
