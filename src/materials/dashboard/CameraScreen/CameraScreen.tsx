'use client';

// CameraScreen is the screen of a camera over the whole dashboard: on a phone and a tablet a dark screen that the
// camera's picture fills, like a phone's own camera; on a computer a light page with the camera in a panel of its own.
// On top the bar of every full-screen tool (ToolBar) with the button that closes it, what the screen is for, a pill
// about it and its one other action; under it whatever the camera shows (a Viewfinder, its buttons, a list).

import type { ReactNode } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import ToolBar from '@/materials/dashboard/ToolBar/ToolBar';

export type CameraScreenProps = {
	// What the screen is for, in the bar and for a screen reader ("Foto van je bon").
	title: string;
	// Closes the screen.
	onClose: () => void;
	// A round button at the end of the bar ("Zoek op gebruikersnaam"), with its icon and its name for a screen reader.
	// Defaults to none.
	action?: ButtonProps;
	// A pill about what the camera counts for ("Dutch Comic Con winter · 63 vandaag"): under the bar on a phone and a
	// tablet, in it on a computer. Defaults to none.
	tag?: TagProps;
	// What the screen holds under its bar.
	children: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The colours follow the width: dark where the camera fills the screen, with DAC's light logo in the bar, light where
// the camera has a panel of its own.
const CameraScreen = ({
	title,
	onClose,
	action,
	tag,
	children,
	className,
}: CameraScreenProps) => {
	const isFilledByCamera = useMediaQuery(BELOW_DESKTOP_QUERY);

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
				<ToolBar
					action={{
						icon: 'close',
						ariaLabel: 'Sluiten',
						onClick: onClose,
					}}
					title={title}
					tag={tag}
					actions={action ? [action] : []}
					logoUrl={isFilledByCamera ? '/media/dac-logo-cutout-white.svg' : undefined}
				/>

				{children}
			</div>
		</div>
	);
};

export default CameraScreen;
