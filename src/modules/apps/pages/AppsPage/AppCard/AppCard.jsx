import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';

// The widest a picture of a screen is drawn, measured on the tile: a laptop's 92 wide in a phone's row and 200 in the
// tile from the tablet up, a phone's 44 and 78.
const SCREEN_SIZES = {
	laptop: {
		default: 92,
		tablet: 200,
	},
	phone: {
		default: 44,
		tablet: 78,
	},
};

/**
 * AppCard is one app on "Apps": a small picture of its own screen or an icon in its place, its name, what it does in
 * one line, and where it runs. Its name is the link to the app, stretched over the whole tile, as on every card; an app
 * that is not there yet says so and links nowhere.
 */
const AppCard = ({
	// A picture of the app's own screen, with screen. Defaults to none: then the tile shows icon.
	media,
	// Which screen the picture shows, and so its shape in the tile: a laptop's (1440 × 900) or a phone's (390 × 844).
	// One of 'laptop', 'phone'. Only with media.
	screen,
	// The name of the icon the tile shows in the place of media ('bell'). Defaults to none: then the tile shows media.
	icon,
	// The app's name.
	title,
	// What the app does, in one line.
	text,
	// Where it runs, each with its icon ("Telefoon, tablet of laptop").
	facts,
	// Where the app opens. Defaults to none: the app is not there yet, and the tile links nowhere.
	url,
	// A word beside the name for an app that is not there yet ("Binnenkort").
	tag,
}) => (
	<article className={classNames('app-card', url && 'is-linked')}>
		<div className={classNames('app-card-picture', screen && `is-${screen}`)}>
			{icon ? (
				<IconMark
					icon={icon}
					size={64}
					shape="square"
				/>
			) : (
				<Media
					{...media}
					variant="plain"
					size={SCREEN_SIZES[screen]}
				/>
			)}
		</div>
		<div className="app-card-body">
			<div className="app-card-head">
				<h2 className="title is-h4 app-card-title">
					{url ? (
						<Interactive
							url={url}
							value={title}
						/>
					) : (
						title
					)}
				</h2>
				{tag && (
					<Tag
						value={tag}
						isPill
					/>
				)}
				{url && <Icon name="arrow-right" />}
			</div>
			<p className="body is-small app-card-text">{text}</p>
			<Meta items={facts} />
		</div>
	</article>
);

export default AppCard;
