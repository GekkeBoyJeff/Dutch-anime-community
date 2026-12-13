'use client';

// Viewfinder is what a camera shows while it looks: the live picture, a frame of four corners to hold something in,
// and the line under it that says what to do. On a phone and a tablet the picture fills the whole screen (CameraScreen),
// dimmed outside the frame; on a computer it fills the panel the page gives it. While the camera is off the frame stays
// in the same place, smaller and dim, with an icon in it and what the page says about the camera under it; turning the
// camera on opens the frame, and until the picture plays its corners breathe and the line says the camera is starting.

import { useEffect, useRef, useState } from 'react';
import type { ReactNode, Ref } from 'react';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Spinner from '@/materials/basics/Spinner/Spinner';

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

// How long the picture must play without changing its size before it is shown. A phone's camera often starts with a
// picture of another size or scale and switches in its first moments; shown at once, the picture would jump.
const STEADY_PICTURE_MS = 400;

const Viewfinder = ({
	videoRef,
	hint,
	icon,
	tone = 'yellow',
	children,
}: ViewfinderProps) => {
	// The picture fades in once the camera's stream has played steadily for a moment, instead of the video's empty black
	// box or a first picture that still changes size; until then a spinner turns in the frame, and it fades out as the
	// picture fades in. A new stream (the camera restarting) empties the video and waits again. Stopping the camera does
	// not empty it, so the icon of a camera that is off hides the picture too.
	const [isPlaying, setIsPlaying] = useState(false);
	const hasStreamPlayedRef = useRef(false);
	const steadyTimerRef = useRef<number | undefined>(undefined);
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

	// Each time the playing picture changes size the wait starts over, so the picture shows once it has stopped changing.
	const waitForSteadyPicture = () => {
		window.clearTimeout(steadyTimerRef.current);
		steadyTimerRef.current = window.setTimeout(() => setIsPlaying(true), STEADY_PICTURE_MS);
	};

	const handlePlaying = () => {
		hasStreamPlayedRef.current = true;
		waitForSteadyPicture();
	};

	const handleResize = () => {
		if (hasStreamPlayedRef.current) {
			waitForSteadyPicture();
		}
	};

	const handleEmptied = () => {
		window.clearTimeout(steadyTimerRef.current);
		hasStreamPlayedRef.current = false;
		setIsPlaying(false);
	};

	useEffect(() => () => window.clearTimeout(steadyTimerRef.current), []);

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
				onPlaying={handlePlaying}
				onResize={handleResize}
				onEmptied={handleEmptied}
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
				<span
					className="viewfinder-loading"
					// The line under the frame already says the camera is starting; the spinner is only to be seen.
					aria-hidden="true"
				>
					<Spinner ariaLabel="Camera starten" />
				</span>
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
