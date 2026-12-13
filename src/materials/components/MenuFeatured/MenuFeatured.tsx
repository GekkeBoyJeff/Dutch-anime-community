// MenuFeatured is the highlighted block beside the pages of a menu, such as the weekly watchparty or the team: a small
// picture or a row of faces, a caption, a title, one sentence and a link.

import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Link from '@/materials/basics/Link/Link';
import type { LinkProps } from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';

export type MenuFeaturedProps = {
	// A small picture at the top, e.g. Amelia. Decorative, so it has no alt text. Defaults to none.
	imageUrl?: string;
	// A row of faces, each a member's photo or Amelia without one (see AvatarProps), e.g. the team. Defaults to none.
	faces?: AvatarProps[];
	// The small line above the title, e.g. "Elke vrijdag · 20:00".
	caption: string;
	// The title, e.g. "Watchparty in #cinema".
	title: string;
	// One sentence under the title. Defaults to none.
	text?: string;
	// The link at the bottom, with an arrow after it, e.g. "Naar de agenda". Defaults to none.
	action?: LinkProps;
};

const MenuFeatured = ({
	imageUrl,
	faces,
	caption,
	title,
	text,
	action,
}: MenuFeaturedProps) => {
	return (
		<div className="menu-featured">
			{imageUrl && (
				<Media
					variant="plain"
					src={imageUrl}
					alt=""
					size={96}
					ratio="1by1"
				/>
			)}
			{faces && (
				<span
					className="menu-featured-faces"
					aria-hidden="true"
				>
					{faces.map((face, index) => (
						<Avatar
							// The faces have no id of their own and never change order.
							key={index}
							src={face.src}
							size={40}
						/>
					))}
				</span>
			)}
			<div className="menu-featured-text">
				<p className="body is-caption menu-featured-caption">{caption}</p>
				<Title
					value={title}
					size={4}
					element="p"
				/>
				{text && (
					<p className="body is-small menu-featured-description">{text}</p>
				)}
				{action && (
					<Link
						url={action.url}
						value={action.value}
						icon="arrow-right"
					/>
				)}
			</div>
		</div>
	);
};

export default MenuFeatured;
