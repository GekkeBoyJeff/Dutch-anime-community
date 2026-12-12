// Viewfinder is what a camera shows while it looks: the live picture, a frame of four corners to hold something in,
// and the line under it that says what to do. It grows into the room its screen gives it (CameraScreen).

import type { Ref } from 'react';

export type ViewfinderProps = {
	// The video element the camera's stream goes into (useBackCamera or useQrCamera gives it).
	videoRef: Ref<HTMLVideoElement>;
	// The line under the picture that says what to do ("Leg de bon plat en houd hem in het kader").
	hint: string;
};

const Viewfinder = ({
	videoRef,
	hint,
}: ViewfinderProps) => (
	<div className="viewfinder">
		<div className="viewfinder-view">
			<video
				// A live camera stream, not a file: Media shows files.
				ref={videoRef}
				muted
				playsInline
				className="viewfinder-video"
			/>
			<div
				className="viewfinder-frame"
				aria-hidden="true"
			>
				<span className="viewfinder-corner is-top-start" />
				<span className="viewfinder-corner is-top-end" />
				<span className="viewfinder-corner is-bottom-start" />
				<span className="viewfinder-corner is-bottom-end" />
			</div>
		</div>

		<p className="body viewfinder-hint">{hint}</p>
	</div>
);

export default Viewfinder;
