// AppCard is one app on "Apps": a picture of it at work, its icon and name, what it does, where you use it, and the
// button that opens it with a line on how it opens.

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

export type AppCardProps = {
	// Which scene is drawn above the text: a round of Anime Pictionary, or a photo from the DAC Photo Booth.
	scene: 'pictionary' | 'photo-booth';
	// The app's name.
	title: string;
	// What the app does, in one or two sentences.
	text: string;
	// The icon beside the name.
	icon: IconName;
	// The colour of the tile behind the icon.
	tone: 'yellow' | 'purple';
	// Where you use it and with what, each a pill with an icon: "Op de stand en het podium".
	facts: TagProps[];
	// The button that opens the app.
	action: ButtonProps;
	// How the app opens, beside the button: "Opent schermvullend".
	note: string;
};

// The widest the photo of the booth is drawn, measured on the dashboard. Its frame keeps one height, so it is wide on a
// phone and upright on a narrow tablet, where the square photo is drawn as high as the frame.
const PHOTO_SIZE: MediaSize = {
	default: 719,
	tablet: 546,
	desktop: 770,
};

// The width of the DAC logo in its round badge on the photo, on a phone; an SVG, so the stylesheet sets its width from
// the tablet up.
const LOGO_SIZE = 28;

// A drawn crow on a tilted sheet, with the time left and the hint: what a player draws during a round.
const PictionaryScene = () => (
	<div className="app-card-picture is-pictionary">
		<div className="app-card-paper">
			<Media
				variant="plain"
				src="/media/pictionary-kraai.svg"
				alt=""
				mode="fit"
			/>
		</div>
		<span className="app-card-chip">
			<Icon name="clock" />
			0:42
		</span>
		<span className="app-card-chip is-bottom-right">
			<Icon name="edit" />
			Een kraai
		</span>
	</div>
);

// A group photo as the booth takes it: the frame's corners, DAC's logo and the count before the picture.
const PhotoBoothScene = () => (
	<div className="app-card-picture is-photo-booth">
		<Media
			src="/media/hmia-2024-groep.webp"
			alt=""
			size={PHOTO_SIZE}
			ratio="16by10"
			crop="50% 50%"
		/>
		<span className="app-card-corner is-top-left" />
		<span className="app-card-corner is-top-right" />
		<span className="app-card-corner is-bottom-left" />
		<span className="app-card-corner is-bottom-right" />
		<span className="app-card-logo">
			<Media
				variant="plain"
				src="/media/dac-logo-cutout.svg"
				alt=""
				size={LOGO_SIZE}
				ratio="1by1"
				mode="fit"
			/>
		</span>
		<span className="app-card-count">3</span>
	</div>
);

const AppCard = ({
	scene,
	title,
	text,
	icon,
	tone,
	facts,
	action,
	note,
}: AppCardProps) => (
	<article
		className="app-card"
		data-colorset="light"
	>
		{scene === 'pictionary' ? <PictionaryScene /> : <PhotoBoothScene />}
		<div className="app-card-body">
			<div className="app-card-head">
				<span className={classNames('app-card-icon', `is-${tone}`)}>
					<Icon name={icon} />
				</span>
				<Title
					text={title}
					size={3}
					element="h2"
				/>
			</div>
			<p className="body app-card-text">{text}</p>
			<div className="app-card-facts">
				{facts.map((fact) => (
					<Tag
						key={fact.value}
						{...fact}
						isPill
					/>
				))}
			</div>
			<div className="app-card-action">
				<Button {...action} />
				<span className="body is-small app-card-note">{note}</span>
			</div>
		</div>
	</article>
);

export default AppCard;
