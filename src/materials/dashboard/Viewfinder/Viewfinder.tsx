'use client';

// Viewfinder is what a camera shows while it looks: the live picture, a frame of four corners to hold something in,
// and the line under it that says what to do. On a phone and a tablet the picture fills the whole screen (CameraScreen),
// dimmed outside the frame; on a computer it fills the panel the page gives it. While the camera is off the frame stays
// in the same place, smaller and dim, with an icon in it and what the page says about the camera under it; turning the
// camera on opens the frame, and until the picture plays its corners breathe and the line says the camera is starting.

import { useState } from 'react';
import type { ReactNode, Ref } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// The colours the frame's corners take: 'yellow' while looking, 'good' when what it read worked, 'red' when not.
export type ViewfinderTone = 'yellow' | 'good' | 'red';

export type ViewfinderProps = {
	// The video element the camera's stream goes into (useBackCamera or useQrCamera gives it).
	videoRef: Ref<HTMLVideoElement>;
	// The line under the frame that says what to do once the picture plays ("Leg de bon plat en houd hem in het
	// kader"); until then the line says "Camera starten…".
	hint: string;
	// An icon in the frame instead of the picture, while the camera is off ('camera' before it is turned on,
	// 'camera-off' when the browser refused it). Defaults to none: the camera is on.
	icon?: IconName;
	// The colour of the corners, for what the camera just read: 'good' when it worked, 'red' when it did not.
	// Defaults to 'yellow': the camera is looking.
	tone?: ViewfinderTone;
	// What stands under the dim frame instead of the hint while the camera is off: what the camera is for, or how to
	// allow it. Defaults to none.
	children?: ReactNode;
};

const Viewfinder = ({
	videoRef,
	hint,
	icon,
	tone = 'yellow',
	children,
}: ViewfinderProps) => {
	// The picture fades in once the camera's stream plays, instead of the video's empty black box appearing first; a
	// new stream (the camera restarting) empties the video and fades in again. Stopping the camera does not empty it, so
	// the icon of a camera that is off hides the picture too.
	const [isPlaying, setIsPlaying] = useState(false);
	// The icon stays in the frame while it fades out as the camera turns on, so the frame keeps the last icon it was
	// given. Setting state during the render, when the icon changed, is React's way to follow a new value without an
	// extra effect.
	const [frameIcon, setFrameIcon] = useState(icon);
	// Where the picture fills the whole screen, the screen is dark already; on a computer the viewfinder is a dark panel
	// of its own on a light page.
	const isFilledByCamera = useMediaQuery(BELOW_DESKTOP_QUERY);
	// The camera is on but its stream does not play yet: starting takes a phone half a second to two seconds.
	const isStarting = !icon && !isPlaying;

	if (icon && icon !== frameIcon) {
		setFrameIcon(icon);
	}

	return (
		<div
			className={classNames('viewfinder', `is-${tone}`, icon && 'is-off', isStarting && 'is-starting', isPlaying && !icon && 'is-playing')}
			data-colorset={isFilledByCamera ? undefined : 'dark'}
		>
			<video
				// A live camera stream, not a file: Media shows files.
				ref={videoRef}
				muted
				playsInline
				className="viewfinder-video"
				onPlaying={() => setIsPlaying(true)}
				onEmptied={() => setIsPlaying(false)}
			/>
			<div
				className="viewfinder-frame"
				aria-hidden="true"
			>
				<span className="viewfinder-corner is-top-start" />
				<span className="viewfinder-corner is-top-end" />
				<span className="viewfinder-corner is-bottom-start" />
				<span className="viewfinder-corner is-bottom-end" />
				{frameIcon && (
					<span className="viewfinder-icon">
						<Icon name={frameIcon} />
					</span>
				)}
			</div>

			<div className="viewfinder-caption">
				{children && <div className="viewfinder-help">{children}</div>}
				<p
					// A new line per state, so the hint fades in when the picture starts instead of swapping its words.
					key={isStarting ? 'starting' : 'hint'}
					className="body viewfinder-hint"
				>
					{isStarting ? 'Camera starten…' : hint}
				</p>
			</div>
		</div>
	);
};

export default Viewfinder;
