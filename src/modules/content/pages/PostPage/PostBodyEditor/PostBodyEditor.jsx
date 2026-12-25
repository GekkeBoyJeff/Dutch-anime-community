import DOMPurify from 'isomorphic-dompurify';
import { useRef, useState } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import TextToolbar, { LINK_ADDRESS_PATTERN } from '@/materials/forms/TextToolbar/TextToolbar';

// What "/" offers, filtered by what follows the slash ("/tus" finds Tussenkop): the kinds of paragraph, and a link,
// each with its name, a line about it and the mark it shows.
const INSERT_OPTIONS = [
	{
		type: 'heading',
		label: 'Tussenkop',
		sub: 'Een kop boven een stuk tekst',
		mark: 'H2',
	},
	{
		type: 'list',
		label: 'Lijst',
		sub: 'Punten onder elkaar',
		mark: '•',
	},
	{
		type: 'quote',
		label: 'Citaat',
		sub: 'Wat iemand zei',
		mark: '“',
	},
	{
		type: 'link',
		label: 'Link',
		sub: 'Naar een pagina of site',
		mark: '↗',
	},
];

// The mark in the margin before each kind of paragraph.
const MARKS = {
	heading: 'H2',
	paragraph: '¶',
	list: '•',
	quote: '“',
};

// The element each kind of paragraph is.
const PARAGRAPH_ELEMENTS = {
	heading: 'h2',
	paragraph: 'p',
	list: 'ul',
	quote: 'blockquote',
};

// A new paragraph, with its own id as React's key.
// type: What part of the text it is, a key of PARAGRAPH_ELEMENTS: a heading, a paragraph, a list or a quote.
// initialHtml: The HTML inside it when it was made. While someone types, the browser holds the text; it is read back
//   from there.
const createParagraph = (type, initialHtml = '') => ({
	id: crypto.randomUUID(),
	type,
	initialHtml,
});

// The tags a post's text may hold, the same as the site lets through (the Content component).
const ALLOWED_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'a', 'ul', 'li', 'h2', 'h3', 'blockquote'];

// Reads stored HTML into paragraphs. A list keeps its <li> items; a quote its text. The HTML is cleaned first: it comes
// from the database, and anyone with edit access to Inhoud could have written something else than this editor does.
const parseParagraphs = (html) => {
	const clean = DOMPurify.sanitize(html, {
		ALLOWED_TAGS,
		ALLOWED_ATTR: ['href'],
		ALLOWED_URI_REGEXP: LINK_ADDRESS_PATTERN,
	});
	const body = new DOMParser().parseFromString(clean, 'text/html').body;
	const paragraphs = [];

	for (const element of Array.from(body.children)) {
		const tag = element.tagName.toLowerCase();

		if (tag === 'h2' || tag === 'h3') {
			paragraphs.push(createParagraph('heading', element.innerHTML));
		} else if (tag === 'ul' || tag === 'ol') {
			paragraphs.push(createParagraph('list', element.innerHTML));
		} else if (tag === 'blockquote') {
			paragraphs.push(createParagraph('quote', element.querySelector('p')?.innerHTML ?? element.innerHTML));
		} else {
			paragraphs.push(createParagraph('paragraph', element.innerHTML));
		}
	}

	return paragraphs.length > 0 ? paragraphs : [createParagraph('paragraph')];
};

// The HTML a paragraph is stored as.
const buildParagraphHtml = (type, inner) => {
	if (type === 'heading') {
		return `<h2>${inner}</h2>`;
	}

	if (type === 'list') {
		return `<ul>${inner}</ul>`;
	}

	if (type === 'quote') {
		return `<blockquote><p>${inner}</p></blockquote>`;
	}

	return `<p>${inner}</p>`;
};

// The text of a paragraph turned into another kind: a list gets one item, a list back to text loses its items.
const convertParagraphHtml = (element, from, to) => {
	if (!element) {
		return to === 'list' ? '<li></li>' : '';
	}

	if (from === 'list') {
		const text = Array.from(element.querySelectorAll('li')).map((item) => item.innerHTML).join(' ');

		return to === 'list' ? element.innerHTML : text;
	}

	return to === 'list' ? `<li>${element.innerHTML}</li>` : element.innerHTML;
};

// The menu "/" opens under an empty line: each kind with its mark, its name and a line about it.
const PostBodyInsertMenu = ({
	// What "/" offers, filtered by what follows the slash.
	items,
	// Called with the kind that is chosen.
	onInsert,
}) => {
	return (
		<div
			className="post-body-editor-insert"
			role="menu"
			aria-label="Invoegen"
			data-colorset="white"
		>
			<p className="body is-caption post-body-editor-insert-label">Invoegen</p>
			{items.map((option) => (
				<Interactive
					key={option.type}
					role="menuitem"
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => onInsert(option.type)}
				>
					<span className="post-body-editor-insert-mark">{option.mark}</span>
					<span className="post-body-editor-insert-text">
						<span className="body is-small">{option.label}</span>
						<span className="body is-caption">{option.sub}</span>
					</span>
				</Interactive>
			))}
		</div>
	);
};

/**
 * PostBodyEditor is the text of a post as it will be on the site: headings, paragraphs, lists and quotes, each with its
 * mark in the margin. The bar above makes bold, italic, a link, a heading or a list; typing "/" in an empty line offers
 * the same.
 *
 * No pictures in the text: the photos of a post sit above it and, for a thank-you post, under it. Each paragraph is its
 * own editable element, so the browser does the typing; the HTML is read back from it. Pasted text comes in plain, so
 * no styles from another site sneak in. The site cleans the HTML again when it shows it.
 */
const PostBodyEditor = ({
	// The text as simple HTML (<h2>, <p>, <ul>, <blockquote>, <strong>, <em>, <a>), as it is stored and shown on the site.
	value,
	// Called with the new HTML after every change.
	onChange,
	// Whether it can be changed. Defaults to true.
	isEditable = true,
}) => {
	const [paragraphs, setParagraphs] = useState(() => parseParagraphs(value));
	const [currentId, setCurrentId] = useState();
	const [slash, setSlash] = useState();
	const [isLinkOpen, setIsLinkOpen] = useState(false);
	const elements = useRef(new Map());

	// Reads every paragraph back from the browser and hands the HTML up. Empty paragraphs are left out.
	const sendHtml = (list = paragraphs) => {
		const html = list
			.map((paragraph) => {
				const inner = elements.current.get(paragraph.id)?.innerHTML ?? paragraph.initialHtml;
				const isEmpty = inner.replace(/<br\s*\/?>|<\/?li>/g, '').trim() === '';

				return isEmpty ? '' : buildParagraphHtml(paragraph.type, inner);
			})
			.join('');

		onChange(html);
	};

	// Waits one frame: a paragraph that was just added is only in the page after React's next render.
	const focusParagraph = (id) => {
		requestAnimationFrame(() => elements.current.get(id)?.focus());
	};

	// Turns a paragraph into another kind, keeping its text.
	const changeType = (id, type) => {
		const next = paragraphs.map((paragraph) => {
			if (paragraph.id !== id) {
				return paragraph;
			}

			const element = elements.current.get(id);
			const converted = createParagraph(type, convertParagraphHtml(element, paragraph.type, type));

			return converted;
		});

		setParagraphs(next);
		setSlash(undefined);
		sendHtml(next);

		const changed = next.find((paragraph, index) => paragraphs[index]?.id === id);

		if (changed) {
			setCurrentId(changed.id);
			focusParagraph(changed.id);
		}
	};

	const handleInput = (paragraph) => {
		const text = elements.current.get(paragraph.id)?.textContent ?? '';

		setSlash(text.startsWith('/') && !text.includes(' ')
			? {
				id: paragraph.id,
				query: text.slice(1).toLowerCase(),
			}
			: undefined);
		sendHtml();
	};

	const handleInsert = (type) => {
		if (!slash) {
			return;
		}

		const element = elements.current.get(slash.id);

		if (element) {
			element.innerHTML = '';
		}

		// "Link" opens the bar's link fields on the emptied line, where the cursor is.
		if (type === 'link') {
			setSlash(undefined);
			element?.focus();
			setIsLinkOpen(true);

			return;
		}

		changeType(slash.id, type);
	};

	const handleKeyDown = (event, paragraph) => {
		const element = elements.current.get(paragraph.id);
		const isEmpty = (element?.textContent ?? '') === '';
		const index = paragraphs.indexOf(paragraph);

		// Enter ends a heading, paragraph or quote and starts a new paragraph; in a list it makes the next item.
		if (event.key === 'Enter' && !event.shiftKey && paragraph.type !== 'list') {
			event.preventDefault();

			const added = createParagraph('paragraph');
			const next = paragraphs.toSpliced(index + 1, 0, added);

			setParagraphs(next);
			setSlash(undefined);
			focusParagraph(added.id);

			return;
		}

		// Backspace in an empty paragraph removes it and goes back to the one before.
		const previous = paragraphs[index - 1];

		if (event.key === 'Backspace' && isEmpty && previous) {
			event.preventDefault();

			const next = paragraphs.toSpliced(index, 1);

			setParagraphs(next);
			sendHtml(next);
			focusParagraph(previous.id);
		}
	};

	const handleAddParagraphAtEnd = () => {
		const added = createParagraph('paragraph');

		setParagraphs([...paragraphs, added]);
		focusParagraph(added.id);
	};

	const current = paragraphs.find((paragraph) => paragraph.id === currentId);
	const insertOptions = INSERT_OPTIONS.filter((option) => option.label.toLowerCase().startsWith(slash?.query ?? ''));

	// "Tussenkop" and "Lijst" turn the paragraph with the cursor into that kind, or back into a paragraph when it is one.
	const handleToggleType = (type) => {
		if (current) {
			changeType(current.id, current.type === type ? 'paragraph' : type);
		}
	};

	return (
		<div className="post-body-editor">
			{isEditable && (
				<TextToolbar
					items={[
						{
							value: 'Tussenkop',
							isPressed: current?.type === 'heading',
							position: 'start',
							onClick: () => handleToggleType('heading'),
						},
						{
							value: 'Lijst',
							isPressed: current?.type === 'list',
							onClick: () => handleToggleType('list'),
						},
					]}
					isLinkOpen={isLinkOpen}
					onLinkOpenChange={setIsLinkOpen}
					onChange={() => sendHtml()}
				/>
			)}

			<div className="post-body-editor-text">
				{paragraphs.map((paragraph) => {
					const Element = PARAGRAPH_ELEMENTS[paragraph.type];

					return (
						<div
							key={paragraph.id}
							className={classNames('post-body-editor-paragraph', `is-${paragraph.type}`)}
						>
							<span
								className="post-body-editor-mark"
								aria-hidden="true"
							>
								{MARKS[paragraph.type]}
							</span>
							<Element
								ref={(element) => {
									if (element) {
										elements.current.set(paragraph.id, element);
									} else {
										elements.current.delete(paragraph.id);
									}
								}}
								className={classNames(paragraph.type === 'heading' ? 'title is-h3' : 'body', 'post-body-editor-editable')}
								contentEditable={isEditable}
								suppressContentEditableWarning
								// The text is set once, cleaned (parseParagraphs); after that the browser holds it while someone types.
								dangerouslySetInnerHTML={{ __html: paragraph.initialHtml }}
								aria-label={paragraph.type === 'heading' ? 'Tussenkop' : 'Tekst'}
								onFocus={() => setCurrentId(paragraph.id)}
								onInput={() => handleInput(paragraph)}
								onKeyDown={(event) => handleKeyDown(event, paragraph)}
								onPaste={(event) => {
									event.preventDefault();
									document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
								}}
							/>
							{slash?.id === paragraph.id && insertOptions.length > 0 && (
								<PostBodyInsertMenu
									items={insertOptions}
									onInsert={handleInsert}
								/>
							)}
						</div>
					);
				})}

				{isEditable && (
					<Interactive onClick={handleAddParagraphAtEnd}>
						<Icon name="plus" />
						Typ verder, of / voor een tussenkop, een lijst of een citaat
					</Interactive>
				)}
			</div>
		</div>
	);
};

export default PostBodyEditor;
