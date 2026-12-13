// Meta is the practical facts of an event or a post in one row: "20:00 · Discord, #cinema · Gratis". Each fact gets a
// small icon instead of a label, so the row stays short; on a narrow screen it wraps. A fact can lead elsewhere, such
// as the convention a con belongs to.
// A consumer can give the icons another colour with --meta-icon-color; not set, they take the colour of the text.

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';

// One fact: a small icon and a short text, such as a clock and '20:00'.
export type MetaItem = {
	// The icon before the text.
	icon?: IconName;
	// The fact itself.
	text: string;
	// Where the fact leads: its text is then a link, with an arrow up and to the right after it. Defaults to none.
	url?: string;
};

export type MetaProps = {
	// The facts, in reading order: usually the time, the place and the price.
	items: MetaItem[];
};

const Meta = ({ items }: MetaProps) => {
	return (
		<ul className="meta">
			{items.map((item) => (
				<li
					key={item.text}
					className="meta-item"
				>
					{item.icon && <Icon name={item.icon} />}
					{item.url && (
						<Link
							value={item.text}
							url={item.url}
							icon="arrow-up-right"
						/>
					)}
					{!item.url && item.text}
				</li>
			))}
		</ul>
	);
};

export default Meta;
