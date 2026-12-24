import parse from 'html-react-parser';
import DOMPurify from 'isomorphic-dompurify';
import type { ElementType } from 'react';

import { classNames } from '@/lib/classNames';

export type ContentProps = {
	// The text. May contain simple HTML such as <strong>, <a> or a list.
	value?: string;
	// The HTML element to render. Defaults to 'div'.
	element?: ElementType;
	// The type: 'large' for an intro (body-l), 'standard' for running text (body) and 'small' for meta
	// (small). Leave it out to keep the type around it, for a label inside a button, tab or menu.
	size?: 'small' | 'standard' | 'large';
	// An id, so another element can point at this text (for example with aria-describedby).
	id?: string;
	// An ARIA role, e.g. 'alert' or 'status' to have screen readers read the text out when it changes.
	role?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Only text formatting is allowed through: no scripts, iframes or images.
const ALLOWED_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'code', 'pre', 'span'];
const ALLOWED_ATTRIBUTES = ['href', 'target', 'rel', 'class'];
// Links may only go to a web page, an e-mail address, a phone number or a place on this site.
// This blocks `javascript:` links, which would run code when clicked.
const ALLOWED_URL_PATTERN = /^(?:https?:|mailto:|tel:|#|\/)/i;

/**
 * Content is a piece of running text: paragraphs, lists, links and the odd heading, as an editor writes them. The
 * HTML in `value` is cleaned first, so text that comes from a database or a form cannot inject scripts into the page.
 * A consumer whose text is softer than its bold words sets --content-strong-color (the colour of bold text; not set,
 * bold text takes the colour of the text around it).
 */
const Content = ({
	value,
	element: Tag = 'div',
	size,
	id,
	role,
	className,
}: ContentProps) => {
	const safeHtml = value
		? DOMPurify.sanitize(value, {
			ALLOWED_TAGS,
			ALLOWED_ATTR: ALLOWED_ATTRIBUTES,
			ALLOWED_URI_REGEXP: ALLOWED_URL_PATTERN,
		})
		: '';

	return (
		<Tag
			className={classNames(
				'content',
				size && 'body',
				size && size !== 'standard' && `is-${size}`,
				className,
			)}
			id={id}
			role={role}
		>
			{safeHtml && parse(safeHtml)}
		</Tag>
	);
};

export default Content;
