// AppCard is one app on "Apps": a small picture of its own screen, its name, what it does in one line, and where it
// runs. Its name is the link to the app, stretched over the whole tile, as on every card; an app that is not there yet
// says so and links nowhere.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';

export type AppCardProps = {
	// A picture of the app's own screen.
	media: MediaProps;
	// Which screen the picture shows, and so its shape in the tile: a laptop's (1440 × 900) or a phone's (390 × 844).
	screen: 'laptop' | 'phone';
	// The app's name.
	title: string;
	// What the app does, in one line.
	text: string;
	// Where it runs, each with its icon ("Telefoon, tablet of laptop").
	facts: MetaItem[];
	// Where the app opens. Defaults to none: the app is not there yet, and the tile links nowhere.
	url?: string;
	// A word beside the name for an app that is not there yet ("Binnenkort"). Defaults to none.
	tag?: string;
};

// The widest a picture of a screen is drawn, measured on the tile: a laptop's 92 wide in a phone's row and 200 in the
// tile from the tablet up, a phone's 44 and 78.
const SCREEN_SIZES: Record<AppCardProps['screen'], MediaSize> = {
	laptop: {
		default: 92,
		tablet: 200,
	},
	phone: {
		default: 44,
		tablet: 78,
	},
};

const AppCard = ({
	media,
	screen,
	title,
	text,
	facts,
	url,
	tag,
}: AppCardProps) => (
	<article className={classNames('app-card', url && 'is-linked')}>
		<div className={classNames('app-card-picture', `is-${screen}`)}>
			<Media
				{...media}
				variant="plain"
				size={SCREEN_SIZES[screen]}
			/>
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
