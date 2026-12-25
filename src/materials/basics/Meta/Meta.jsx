import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';

// One fact: a tag with its icon when it has a colour, otherwise its icon and its text or link.
const MetaFact = ({
	// The fact to draw.
	item,
}) => {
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

/**
 * Meta is the practical facts of an event or a post in one row: "20:00 · Discord, #cinema · Gratis". Each fact gets a
 * small icon instead of a label, so the row stays short; on a narrow screen it wraps. A fact can lead elsewhere, such
 * as the convention a con belongs to, or be a tag, such as what DAC does at a con.
 * A consumer can give the icons another colour with --meta-icon-color; not set, they take the colour of the text.
 */
const Meta = ({ items }) => {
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
