import { classNames } from '@/lib/classNames';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Media from '@/materials/basics/Media/Media';

export type SplashStageProps = {
	// What Amelia says while she hops: 'Hoi!'. Defaults to none: she stands still and says nothing.
	greeting?: string;
	// Whether the scene makes way for what is behind it once she has said it: the circle fades where it stands and the lines
	// fly past. Defaults to false.
	isLeaving?: boolean;
};

/**
 * SplashStage is the scene the app opens with: Amelia hugging Discord's mascot in a white circle before the gold lines.
 * The circle hides her below its edge and lets her bow stick out above it. With a greeting she ducks, hops up and says
 * it; without one she stands still. It stands where the phone's own opening picture has its circle: the app's icon in
 * the middle on Android, StartupImage on an iPhone. Its movement needs no script, and begins after
 * `--splash-stage-start`.
 */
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
			<div className="splash-stage-mascot">
				<Media
					variant="plain"
					src="/media/amelia-knuffel.webp"
					alt=""
					size={272}
					ratio="1by1"
					mode="fit"
					isInstant
				/>
			</div>
		</div>
		{greeting && <p className="splash-stage-greeting">{greeting}</p>}
	</div>
);

export default SplashStage;
