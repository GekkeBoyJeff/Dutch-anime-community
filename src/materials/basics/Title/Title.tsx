// Title is a heading. How big it looks (`size`) and which HTML element it is (`element`) are chosen separately, so the
// page outline stays right whatever size the design asks for.

import parse from 'html-react-parser';
import DOMPurify from 'isomorphic-dompurify';
import type { ElementType } from 'react';

import { classNames } from '@/lib/classNames';

// How big a title looks (see TitleProps).
export type TitleSize = 'jumbo' | 'display' | 'headline' | 1 | 2 | 3 | 4 | 'part' | 'card' | 'section' | 'caption' | 'caption-caps';

export type TitleProps = {
	// The editor's text. May contain a little HTML, such as an <em> or a <br>, which Title cleans. Use this or text.
	value?: string;
	// Plain text, shown exactly as typed, for text from outside the team such as a mail subject or a member's name. Use
	// this or value.
	text?: string;
	// How big it looks: 'jumbo' (a single big word, such as Thank you), 'display' (the largest title, once per page),
	// 'headline' (as large as 1 but heavy: the name or greeting a dashboard page opens with, or the big word of a dark
	// block), then 1 (section titles) to 4 (item titles and names), 'part' (as large as 4 but semibold: the heading of a
	// part of a dashboard page that stands over cream cards or a row of cards, such as "Je status" or "Op de planning"),
	// 'card' (the heading in the head of a card, such as "Komend" or "Programma": in the size of running text and
	// semibold, on every screen), 'section' (the small heading of a part of a dashboard page drawn without cards: in
	// grey capitals on a phone, in the size of running text and semibold from the tablet up), 'caption' (the small
	// title over a group of fields or choices) and 'caption-caps' (the same size in grey capitals, over a list or a
	// group of options in a panel or a dialog). Defaults to 2.
	size?: TitleSize;
	// The HTML element. Defaults to the heading that matches the size (size 3 gives an <h3>, display, headline and jumbo
	// an <h1>, a caption of either kind a <p>), so you can make an <h2> look like an h4, or give a <p> the look of a
	// heading.
	element?: ElementType;
	// The element's id, for an anchor or an aria-labelledby. Defaults to none.
	id?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The element a size is when none is given: the page's <h1> for jumbo, display and headline, the heading of its level
// for 1 to 4, an <h2> for the heading of a part of a page or of a card, and a <p> for a caption of either kind, which
// has no level of its own.
const DEFAULT_ELEMENTS: Record<TitleSize, 'h1' | 'h2' | 'h3' | 'h4' | 'p'> = {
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

const Title = ({
	value,
	text,
	size = 2,
	element,
	id,
	className,
}: TitleProps) => {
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
