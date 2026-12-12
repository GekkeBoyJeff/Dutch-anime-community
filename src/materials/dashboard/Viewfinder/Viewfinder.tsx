'use client';

// Viewfinder is what a camera shows while it looks: the live picture, a frame of four corners to hold something in,
// and the line under it that says what to do. On a phone and a tablet the picture fills the whole screen (CameraScreen),
// dimmed outside the frame; on a computer it fills the panel the page gives it. While the camera is off the frame stays
// where it is, smaller and dim, with an icon in it and what the page says about the camera under it, so turning the
// camera on only opens the frame and fades the picture in.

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
	// The line under the frame that says what to do ("Leg de bon plat en houd hem in het kader").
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
	// Where the picture fills the whole screen, the screen is dark already; on a computer the viewfinder is a dark panel
	// of its own on a light page.
	const isFilledByCamera = useMediaQuery(BELOW_DESKTOP_QUERY);

	return (
		<div
			className={classNames('viewfinder', `is-${tone}`, icon && 'is-off', isPlaying && !icon && 'is-playing')}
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
				{icon && (
					<span className="viewfinder-icon">
						<Icon name={icon} />
					</span>
				)}
			</div>

			{icon ? <div className="viewfinder-help">{children}</div> : <p className="body viewfinder-hint">{hint}</p>}
		</div>
	);
};

export default Viewfinder;
