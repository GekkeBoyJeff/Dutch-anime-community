import type { UseQueryResult } from '@tanstack/react-query';
import { useQueries } from '@tanstack/react-query';
import DOMPurify from 'isomorphic-dompurify';
import type { SyntheticEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { ConversationAttachment } from '@/modules/messages/components/MessageConversation/MessageConversation';
import { mailPictureQuery } from '@/modules/messages/data/mailPictures';

export type MailHtmlProps = {
	// The mail's row, which mail-image checks the member may read before it fetches a picture from the web.
	mailId: number;
	// The mail's HTML as mail-sync cleaned and stored it, without the quote of an earlier mail (cutQuotedHtml).
	html: string;
	// The parts of the mail its HTML shows as pictures (cid:), fetched from the mailbox like its files.
	pictures: ConversationAttachment[];
};

// The pictures the frame waits for: a part of the mail (cid:), or a picture on the web over https. Every other address
// stays as it is, and the frame's policy loads none of them.
const FETCHED_PICTURE_PATTERN = /^(?:cid:|https:)/i;

// The most pictures fetched for one mail, the first ones it shows; mail-sync keeps no more than 30 pictures from the web
// in a mail either. All are asked for at once: the query library has no simple way to ask a few at a time.
const MAX_PICTURES = 30;

// The highest the frame grows, so a mail made to be endless cannot make the page so: far more than a mail of hundreds of
// lines needs. What a mail holds below it is cut off.
const MAX_FRAME_HEIGHT = 20000;

// What the frame's document may load: the pictures this component hands it (blob:), those written into the mail
// (data:), and styles in the mail. Nothing from the web, also not a picture or a font a style of the mail points at
// (url(…)), so the sender never learns that the mail was opened.
const FRAME_POLICY = "default-src 'none'; img-src blob: data:; style-src 'unsafe-inline'";

// The frame's own layout: no margin around the mail, the frame as high as the mail (so only a mail wider than the
// card scrolls, sideways), pictures and tables no wider than the card (a picture keeping its shape when its own
// height is fixed), and no space between the paragraphs of a mail from Outlook, whose own stylesheet (which no mail
// keeps) sets that. The site's typeface is loaded in the page, not in the frame, so a mail without fonts of its own
// reads in the system's, the fallback the site's own type names.
const FRAME_STYLE = [
	'html { overflow: hidden; color-scheme: light; }',
	'body { margin: 0; overflow-x: auto; overflow-wrap: break-word; font-family: system-ui, sans-serif; }',
	'img { max-inline-size: 100%; block-size: auto; object-fit: contain; }',
	'table { max-inline-size: 100%; }',
	'.MsoNormal { margin: 0; }',
].join(' ');

// What the frame shows, and the addresses of the pictures it waits for.
type MailFrame = {
	document: string;
	sources: string[];
};

// The document the frame shows. mail-sync cleaned the mail when it stored it; DOMPurify's own profile is a safety net
// here (no script, no on… attribute, no javascript: address), without any data-* attribute of the mail, so the mail
// cannot name a picture in data-mail-src itself. On what it leaves, every link opens in a new tab without telling the
// site where it came from, and every picture to fetch loses its address, which waits in data-mail-src until the
// picture is here, so the browser never asks the sender's server for it; a picture past the first MAX_PICTURES stays
// empty. DOMPurify gives no element only when the browser cannot make a document; the frame then stays empty.
const buildMailFrame = (html: string): MailFrame => {
	const body = DOMPurify.sanitize(html, {
		ALLOW_DATA_ATTR: false,
		RETURN_DOM: true,
	});
	const sources = new Set<string>();

	for (const link of body?.querySelectorAll('a[href]') ?? []) {
		link.setAttribute('target', '_blank');
		link.setAttribute('rel', 'noopener noreferrer');
	}

	for (const picture of body?.querySelectorAll('img') ?? []) {
		const source = picture.getAttribute('src') ?? '';

		if (!FETCHED_PICTURE_PATTERN.test(source)) {
			continue;
		}

		picture.removeAttribute('src');

		if (sources.has(source) || sources.size < MAX_PICTURES) {
			picture.setAttribute('data-mail-src', source);
			sources.add(source);
		}
	}

	return {
		document: `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${FRAME_POLICY}"><style>${FRAME_STYLE}</style></head><body>${body?.innerHTML ?? ''}</body></html>`,
		sources: [...sources],
	};
};

// The pictures that have arrived, in the order of the frame's sources. With this function always the same, useQueries
// gives the same list until a picture arrives, so the frame is only filled in again then.
const selectPictures = (results: UseQueryResult<Blob | null>[]) => results.map((result) => result.data);

/**
 * MailHtml is a mail that came in, shown as its sender made it: its HTML in a frame in which nothing can run and that
 * loads nothing from the web, as high as the mail and in the type of the card around it, with its pictures fetched
 * through DAC's own server, so the sender never sees who opens it. MessageConversation shows it in the card of a mail
 * with HTML.
 *
 * This page reaches into the frame's document (allow-same-origin) to give it its type, its height and its pictures;
 * without allow-scripts nothing in that document runs, also if cleaning ever missed something. allow-popups with
 * allow-popups-to-escape-sandbox opens a link of the mail in a normal tab.
 */
const MailHtml = ({
	mailId,
	html,
	pictures,
}: MailHtmlProps) => {
	const [mailDocument, setMailDocument] = useState<Document>();
	const [height, setHeight] = useState<number>();
	// One blob: address per picture, made once and taken back when the card goes, so a picture that arrives does not
	// make the ones already shown load again.
	const pictureAddressesRef = useRef(new Map<Blob, string>());
	const frame = useMemo(() => buildMailFrame(html), [html]);
	const pictureData = useQueries({
		queries: frame.sources.map((source) => mailPictureQuery(mailId, source, pictures)),
		combine: selectPictures,
	});

	// Once the mail has loaded, it gets the size, line height and colour of the frame's type, which is the card's: the
	// mail's own, where it has them, win.
	const handleLoad = (event: SyntheticEvent<HTMLIFrameElement>) => {
		const loadedDocument = event.currentTarget.contentDocument;

		if (!loadedDocument) {
			return;
		}

		const type = getComputedStyle(event.currentTarget);

		loadedDocument.body.style.fontSize = type.fontSize;
		loadedDocument.body.style.lineHeight = type.lineHeight;
		loadedDocument.body.style.letterSpacing = type.letterSpacing;
		loadedDocument.body.style.color = type.color;
		setMailDocument(loadedDocument);
	};

	// The frame follows the height of the mail in it, up to MAX_FRAME_HEIGHT: also when a picture arrives or the card
	// gets wider or narrower.
	useEffect(() => {
		if (!mailDocument) {
			return;
		}

		const mailRoot = mailDocument.documentElement;
		const observer = new ResizeObserver(() => setHeight(Math.min(Math.ceil(mailRoot.getBoundingClientRect().height), MAX_FRAME_HEIGHT)));

		observer.observe(mailRoot);

		return () => observer.disconnect();
	}, [mailDocument]);

	// Puts every picture that has arrived in its places, from its own blob: address.
	useEffect(() => {
		if (!mailDocument) {
			return;
		}

		const waitingPictures = [...mailDocument.querySelectorAll('img[data-mail-src]')];

		frame.sources.forEach((source, index) => {
			const picture = pictureData[index];

			if (!picture) {
				return;
			}

			const address = pictureAddressesRef.current.get(picture) ?? URL.createObjectURL(picture);

			pictureAddressesRef.current.set(picture, address);

			for (const waitingPicture of waitingPictures) {
				if (waitingPicture.getAttribute('data-mail-src') === source && waitingPicture.getAttribute('src') !== address) {
					waitingPicture.setAttribute('src', address);
				}
			}
		});
	}, [mailDocument, frame.sources, pictureData]);

	// Takes the blob: addresses back when the card goes.
	useEffect(() => {
		const pictureAddresses = pictureAddressesRef.current;

		return () => {
			for (const address of pictureAddresses.values()) {
				URL.revokeObjectURL(address);
			}

			pictureAddresses.clear();
		};
	}, []);

	return (
		<iframe
			title="Inhoud van de mail"
			className="mail-html"
			srcDoc={frame.document}
			sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
			// The height is the mail's, measured in its document; no class can know it.
			style={{ blockSize: height }}
			onLoad={handleLoad}
		/>
	);
};

export default MailHtml;
