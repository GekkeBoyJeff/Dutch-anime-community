import { classNames } from '@/lib/classNames';

/**
 * Section is one block of a page. Every block on the site is one, with the same padding and corner whatever its colour,
 * so the space from the text of one block to the next is always the same. On the white panel that holds the page the
 * sections sit a small gap apart (SiteFrame.scss); a white section on that white panel shows only its space, no edge.
 */
const Section = ({
	element: Tag = 'section',
	colorset,
	size = 'm',
	id,
	children,
	className,
}) => {
	return (
		<Tag
			id={id}
			className={classNames('section', size !== 'm' && `is-${size}`, className)}
			data-colorset={colorset}
		>
			{children}
		</Tag>
	);
};

export default Section;
