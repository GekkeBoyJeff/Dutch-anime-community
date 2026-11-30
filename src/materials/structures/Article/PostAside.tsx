// PostAside is what a post is about, beside its text on columns 10–12 (under the text on a tablet and a phone): the
// partner it is with, with their logo, one line and their button, or the event it is about, with its date and a link to
// the agenda. Each post shows only what it has.

import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import DateTile from '@/materials/basics/DateTile/DateTile';
import type { DateTileProps } from '@/materials/basics/DateTile/DateTile';
import Link from '@/materials/basics/Link/Link';
import type { LinkProps } from '@/materials/basics/Link/Link';

export type PostAsideProps = {
	// The small heading: "Over de partner" or "Over dit evenement".
	label: string;
	// The name of the partner or the event, e.g. "Dutch Comic Con winter".
	title: string;
	// The partner's website or the event's day and place, e.g. "Za 21 en zo 22 november · Jaarbeurs Utrecht". Defaults
	// to none.
	detail?: string;
	// One line about the partner. Defaults to none.
	text?: string;
	// The partner's logo, round before the name. Defaults to none: only the name shows.
	logoUrl?: string;
	// The event's date before the name, as a DateTile: day and short month. Defaults to none.
	date?: DateTileProps;
	// The partner's button, an outline button on every partner post. Defaults to none.
	action?: ButtonProps;
	// The link at the bottom, e.g. "Bekijk in de agenda". Defaults to none.
	link?: LinkProps;
};

const PostAside = ({
	label,
	title,
	detail,
	text,
	logoUrl,
	date,
	action,
	link,
}: PostAsideProps) => {
	return (
		<aside className="post-aside">
			<p className="post-aside-label">{label}</p>

			<div className="post-aside-head">
				{logoUrl && (
					<Avatar
						size={48}
						src={logoUrl}
					/>
				)}
				{date && (
					<DateTile {...date} />
				)}
				<div>
					<p className="title is-h4">{title}</p>
					{detail && (
						<p className="body is-small post-aside-detail">{detail}</p>
					)}
				</div>
			</div>

			{text && (
				<p className="body is-small post-aside-description">{text}</p>
			)}

			{/* The button and the link get their props by name, never as a spread object: whatever else such an object
			holds would otherwise land on the <a> as an attribute. */}
			{action && (
				<Button
					icon="arrow-up-right"
					value={action.value}
					url={action.url}
					target={action.target}
					variant={action.variant}
					className="post-aside-button"
				/>
			)}

			{link && (
				<Link
					icon="arrow-right"
					value={link.value}
					url={link.url}
					className="post-aside-link"
				/>
			)}
		</aside>
	);
};

export default PostAside;
