// CameraScreen is a dark screen over the whole dashboard, like a phone's own camera: a bar with the button that closes
// it and what the screen is for, and under it whatever the camera shows (a Viewfinder, its buttons, a list).

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';

export type CameraScreenProps = {
	// What the screen is for, in the bar and for a screen reader ("Foto van je bon").
	title: string;
	// Closes the screen.
	onClose: () => void;
	// What the screen holds under its bar.
	children: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const CameraScreen = ({
	title,
	onClose,
	children,
	className,
}: CameraScreenProps) => (
	<div
		className={classNames('camera-screen', className)}
		data-colorset="dark"
		role="dialog"
		aria-modal="true"
		aria-label={title}
	>
		<div className="camera-screen-bar">
			<Button
				variant="outline-on-photo"
				size="small"
				icon="close"
				ariaLabel="Sluiten"
				onClick={onClose}
			/>
			<Title
				value={title}
				size={4}
				element="p"
			/>
			<span className="camera-screen-bar-space" />
		</div>

		{children}
	</div>
);

export default CameraScreen;
