import { useState } from 'react';
import type { AnimationEvent } from 'react';

import { classNames } from '@/lib/classNames';
import Media from '@/materials/basics/Media/Media';
import SplashStage from '@/materials/components/SplashStage/SplashStage';

export type SplashScreenProps = {
	// The first name of who is signed in, from their last visit, for "Hoi Name!". Defaults to none: she says just "Hoi!".
	firstName?: string;
	// Whether nobody is signed in on this device: then the stage stays. Defaults to false, also while it is not known yet.
	isSignedOut?: boolean;
};

/**
 * SplashScreen is what the installed app shows while it opens: the stage with Amelia, who says hoi, and the logo with
 * the name at the foot. After two seconds the stage flies past and the logo lands in the top bar; a tap skips it.
 * Whoever is not signed in keeps the stage, which "Inloggen" goes on with (SignIn). It stands in the page's HTML and
 * moves with CSS alone, so it is there before any script. Except on an iPhone it first waits 0.3 seconds: Android's own
 * opening screen then fades away over it.
 */
const SplashScreen = ({
	firstName,
	isSignedOut = false,
}: SplashScreenProps) => {
	const [isShown, setIsShown] = useState(true);
	const [isSkipped, setIsSkipped] = useState(false);

	if (!isShown) {
		return null;
	}

	// The last movement is that of the screen itself; those of what it holds end earlier.
	const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget) {
			setIsShown(false);
		}
	};

	return (
		// The tap only saves time: everything behind the splash comes by itself, so there is nothing to reach with a key.
		<div
			className={classNames('splash-screen', !isSignedOut && 'is-leaving', isSkipped && 'is-skipped')}
			data-colorset="primary"
			aria-hidden="true"
			onClick={() => setIsSkipped(true)}
			onAnimationEnd={handleAnimationEnd}
		>
			<SplashStage
				greeting={firstName ? `Hoi ${firstName}!` : 'Hoi!'}
				isLeaving={!isSignedOut}
			/>
			<div className="splash-screen-brand">
				<Media
					variant="plain"
					src="/media/dac-logo-cutout.svg"
					alt=""
					size={40}
					ratio="1by1"
					mode="fit"
					isInstant
				/>
				<p>Dutch Anime Community</p>
			</div>
		</div>
	);
};

export default SplashScreen;
