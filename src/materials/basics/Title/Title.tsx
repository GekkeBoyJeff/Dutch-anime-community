// Title is a heading. How big it looks (`size`) and which HTML element it is (`element`) are chosen separately, so the
// page outline stays right whatever size the design asks for.

import parse from 'html-react-parser';
import DOMPurify from 'isomorphic-dompurify';
import type { ElementType } from 'react';

import { classNames } from '@/lib/classNames';

export type TitleProps = {
	// The editor's text. May contain a little HTML, such as an <em> or a <br>, which Title cleans. Use this or text.
	value?: string;
	// Plain text, shown exactly as typed, for text from outside the team such as a mail subject or a member's name. Use
	// this or value.
	text?: string;
	// How big it looks: 'jumbo' (a single big word, such as Thank you), 'display' (the largest title, once per page),
	// then 1 (section titles) to 4 (item titles and names). Defaults to 2.
	size?: 'jumbo' | 'display' | 1 | 2 | 3 | 4;
	// The HTML element. Defaults to the heading that matches the size (size 3 gives an <h3>, display and jumbo an
	// <h1>), so you can make an <h2> look like an h4, or give a <p> the look of a heading.
	element?: ElementType;
	// The element's id, for an anchor or an aria-labelledby. Defaults to none.
	id?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Title = ({
	value,
	text,
	size = 2,
	element,
	id,
	className,
}: TitleProps) => {
	const isNamed = typeof size === 'string';
	const Tag = element ?? (isNamed ? 'h1' : `h${size}`);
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
