import parse from 'html-react-parser';
import DOMPurify from 'isomorphic-dompurify';

import { classNames } from '@/lib/classNames';

// The element a size is when none is given: the page's <h1> for jumbo, display and headline, the heading of its level
// for 1 to 4, an <h2> for the heading of a part of a page or of a card, and a <p> for a caption of either kind, which
// has no level of its own.
const DEFAULT_ELEMENTS = {
	jumbo: 'h1',
	display: 'h1',
	headline: 'h1',
	1: 'h1',
	2: 'h2',
	3: 'h3',
	4: 'h4',
	part: 'h2',
	card: 'h2',
	section: 'h2',
	caption: 'p',
	'caption-caps': 'p',
};

/**
 * Title is a heading. How big it looks (`size`) and which HTML element it is (`element`) are chosen separately, so the
 * page outline stays right whatever size the design asks for.
 */
const Title = ({
	value,
	text,
	size = 2,
	element,
	id,
	className,
}) => {
	const isNamed = typeof size === 'string';
	const Tag = element ?? DEFAULT_ELEMENTS[size];
	// A title may carry a little markup (an <em>, a <br>), and it can come from the database (the page editor), so only
	// that markup gets through: no links, images, frames or attributes.
	const content = value && parse(DOMPurify.sanitize(value, {
		ALLOWED_TAGS: ['em', 'strong', 'b', 'i', 'br', 'span'],
		ALLOWED_ATTR: ['class'],
	}));

	return (
		<Tag
			id={id}
			className={classNames('title', isNamed ? `is-${size}` : `is-h${size}`, className)}
		>
			{text ?? content}
		</Tag>
	);
};

export default Title;
