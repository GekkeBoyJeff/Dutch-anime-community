import { classNames } from '@/lib/classNames';
import Link from '@/materials/basics/Link/Link';

/**
 * AnnouncementBar is a thin dark bar with one line of news, shown above the site's menu on every page.
 */
const AnnouncementBar = ({
	lead,
	text,
	action,
	className,
}) => {
	return (
		<div
			className={classNames('announcement-bar', className)}
			data-colorset="dark"
		>
			<p className="announcement-bar-text">
				{lead && <strong>{lead}</strong>}
				{lead ? ` ${text}` : text}
			</p>
			{action && (
				<Link
					value={action.value}
					url={action.url}
				/>
			)}
		</div>
	);
};

export default AnnouncementBar;
