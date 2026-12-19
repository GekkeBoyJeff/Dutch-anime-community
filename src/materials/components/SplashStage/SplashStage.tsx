// SplashStage is the scene the app opens with: Amelia hugging Discord's mascot in a white circle, with her bow over its
// edge, before the gold lines. With a greeting she hops and says it while the stars fly out from behind her; without one she
// stands still. It fills the nearest positioned element, with her a little above the middle, and draws no background of
// its own. Its movement needs no script, so it plays before the page has loaded.

import { classNames } from '@/lib/classNames';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Media from '@/materials/basics/Media/Media';

export type SplashStageProps = {
	// What Amelia says while she hops: 'Hoi!'. Defaults to none: she stands still and says nothing.
	greeting?: string;
	// Whether the scene makes way for what is behind it once she has said it: Amelia fades and the lines fly past. Defaults
	// to false.
	isLeaving?: boolean;
};

const SplashStage = ({
	greeting,
	isLeaving = false,
}: SplashStageProps) => (
	<div
		className={classNames('splash-stage', greeting && 'is-greeting', isLeaving && 'is-leaving')}
		aria-hidden="true"
	>
		<div className="splash-stage-lines">
			<GoldLines variant="splash" />
		</div>
		<div className="splash-stage-circle">
			<Media
				variant="plain"
				src="/media/amelia-knuffel.webp"
				alt=""
				size={250}
				ratio="1by1"
				mode="fit"
				isInstant
			/>
		</div>
		{greeting && <p className="splash-stage-greeting">{greeting}</p>}
	</div>
);

export default SplashStage;
