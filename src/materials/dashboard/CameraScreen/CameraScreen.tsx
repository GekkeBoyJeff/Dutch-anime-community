// CameraScreen is a dark screen over the whole dashboard, like a phone's own camera: a bar with the button that closes
// it, what the screen is for and its one other action, and under it whatever the camera shows (a Viewfinder, its
// buttons, a list).

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';

export type CameraScreenProps = {
	// What the screen is for, in the bar and for a screen reader ("Foto van je bon").
	title: string;
	// Closes the screen.
	onClose: () => void;
	// A round button at the end of the bar ("Zoek op gebruikersnaam"), with its icon and its name for a screen reader.
	// Defaults to none: the bar keeps the title in the middle.
	action?: ButtonProps;
	// What the screen holds under its bar.
	children: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const CameraScreen = ({
	title,
	onClose,
	action,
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
			{action ? (
				<Button
					variant="outline-on-photo"
					size="small"
					{...action}
				/>
			) : <span className="camera-screen-bar-space" />}
		</div>

		{children}
	</div>
);

export default CameraScreen;
