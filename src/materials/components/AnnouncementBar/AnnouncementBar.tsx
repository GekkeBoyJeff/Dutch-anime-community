// AnnouncementBar is a thin dark bar with one line of news, shown above the site's menu on every page.

import { classNames } from '@/lib/classNames';
import Link from '@/materials/basics/Link/Link';

// The link at the end of the bar.
export type AnnouncementBarLink = {
	// The link text, e.g. "Bekijk".
	value: string;
	// Where it goes: a page of the site or a full address.
	url: string;
};

export type AnnouncementBarProps = {
	// The first part, shown bold, e.g. "Dutch Comic Con winter".
	lead?: string;
	// The rest of the line, e.g. "· kom langs bij stand 4.112".
	text: string;
	// An optional link after the text.
	action?: AnnouncementBarLink;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const AnnouncementBar = ({
	lead,
	text,
	action,
	className,
}: AnnouncementBarProps) => {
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
					className="announcement-bar-link"
				/>
			)}
		</div>
	);
};

export default AnnouncementBar;
