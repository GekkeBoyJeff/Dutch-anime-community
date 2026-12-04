// Meta is the practical facts of an event or a post in one row: "20:00 · Discord, #cinema · Gratis". Each fact gets a
// small icon instead of a label, so the row stays short; on a narrow screen it wraps.
// A consumer can give the icons another colour with --meta-icon-color; not set, they take the colour of the text.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// One fact: a small icon and a short text, such as a clock and '20:00'.
export type MetaItem = {
	// The icon before the text.
	icon?: IconName;
	// The fact itself.
	text: string;
};

export type MetaProps = {
	// The facts, in reading order: usually the time, the place and the price.
	items: MetaItem[];
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Meta = ({
	items,
	className,
}: MetaProps) => {
	return (
		<ul className={classNames('meta', className)}>
			{items.map((item) => (
				<li
					key={item.text}
					className="meta-item"
				>
					{item.icon && <Icon name={item.icon} />}
					{item.text}
				</li>
			))}
		</ul>
	);
};

export default Meta;
