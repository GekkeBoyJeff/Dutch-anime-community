import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import type { MenuFeaturedProps } from '@/types/shapes';

/**
 * MenuFeatured is the highlighted block beside the pages of a menu, such as the weekly watchparty or the team: a small
 * picture or a row of faces, a caption, a title, one sentence and a link.
 */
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
				<AvatarStack
					items={faces}
					size={40}
				/>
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
