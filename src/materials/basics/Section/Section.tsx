import type { ElementType, ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

// The colour themes a section can switch to. Each one is a [data-colorset='…'] block in
// src/design-system/theme.scss; add a name here when you add a block there.
export const COLORSETS = ['white', 'light', 'secondary', 'primary', 'yellow', 'dark'] as const;
export type Colorset = (typeof COLORSETS)[number];

export type SectionProps = {
	// The HTML element to render, e.g. 'header' or 'footer'. Defaults to 'section'.
	element?: ElementType;
	// The colour theme for everything inside. Components read their colours from it, so none needs a colour prop.
	// Leave it out to keep the colours around it.
	colorset?: Colorset;
	// How much space the section has above and below its content, chosen by what the block is, never by its colour:
	// s for strips (numbers) and page headers, m for most blocks, l for the hero and the closing section.
	// Defaults to m.
	size?: 's' | 'm' | 'l';
	// An id, so a link can jump to this section: '/contact#logo-en-fotos'.
	id?: string;
	// The content of the block, usually a Container.
	children?: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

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
}: SectionProps) => {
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
