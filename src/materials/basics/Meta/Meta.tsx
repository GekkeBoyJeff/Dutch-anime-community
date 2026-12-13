// Meta is the practical facts of an event or a post in one row: "20:00 · Discord, #cinema · Gratis". Each fact gets a
// small icon instead of a label, so the row stays short; on a narrow screen it wraps. A fact can lead elsewhere, such
// as the convention a con belongs to, or be a tag, such as what DAC does at a con.
// A consumer can give the icons another colour with --meta-icon-color; not set, they take the colour of the text.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';

// One fact: a small icon and a short text, such as a clock and '20:00'.
export type MetaItem = {
	// The icon before the text.
	icon?: IconName;
	// The fact itself.
	text: string;
	// Where the fact leads: its text is then a link, with an arrow up and to the right after it. Defaults to none.
	url?: string;
	// Draws the fact as a tag of this colour (see Tag), with its icon inside the tag but never as a link (a url is not
	// drawn), such as "Stand" in butter for what DAC does at a con; tags side by side stand closer together. Defaults to
	// none: an icon and plain text.
	tone?: TagTone;
};

export type MetaProps = {
	// The facts, in reading order: usually the time, the place and the price.
	items: MetaItem[];
};

type MetaFactProps = {
	// The fact to draw.
	item: MetaItem;
};

// One fact: a tag with its icon when it has a colour, otherwise its icon and its text or link.
const MetaFact = ({ item }: MetaFactProps) => {
	if (item.tone) {
		return (
			<Tag
				value={item.text}
				tone={item.tone}
				icon={item.icon}
				isPill
			/>
		);
	}

	return (
		<>
			{item.icon && <Icon name={item.icon} />}
			{item.url && (
				<Link
					value={item.text}
					url={item.url}
					icon="arrow-up-right"
				/>
			)}
			{!item.url && item.text}
		</>
	);
};

const Meta = ({ items }: MetaProps) => {
	return (
		<ul className="meta">
			{items.map((item) => (
				<li
					key={item.text}
					className={classNames('meta-item', item.tone && 'is-tag')}
				>
					<MetaFact item={item} />
				</li>
			))}
		</ul>
	);
};

export default Meta;
