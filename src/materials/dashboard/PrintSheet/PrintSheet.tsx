'use client';

import type { ReactNode } from 'react';
import { useEffect, useEffectEvent, useRef } from 'react';
import { createPortal } from 'react-dom';

import { classNames } from '@/lib/classNames';

export type PrintSheetProps = {
	// What goes on paper: the A4 page or pages.
	children: ReactNode;
	// Called once the print dialog closes, printed or not, to take the sheet away again.
	onDone: () => void;
	// The class of the module's own print styles ('year-overview-print').
	className?: string;
};

/**
 * PrintSheet is one or more A4 pages printed without a pdf package: the pages are drawn as HTML straight under
 * `<body>`, the browser's print dialog opens (where "Opslaan als pdf" makes the file), and a print stylesheet hides the
 * rest. On screen the pages are laid out but hidden, so what they hold can measure itself (a survey's pdf splits into
 * sheets).
 *
 * "Geld" prints the claims to pay with their receipts and the year overview with it; "Enquêtes" prints a survey's
 * results. Mount it to print: a frame later, when what it holds has settled, it opens the dialog once its pictures have
 * loaded, so the receipts are on paper too.
 */
const PrintSheet = ({
	children,
	onDone,
	className,
}: PrintSheetProps) => {
	const sheetRef = useRef<HTMLDivElement>(null);
	// The latest onDone, read when printing ends, so the effect below runs once, when the sheet appears: a new onDone
	// from a render of the page must not open the print dialog again.
	const handleAfterPrint = useEffectEvent(() => onDone());

	useEffect(() => {
		const listener = () => handleAfterPrint();
		// What renders again right after it appears, such as a report that measured itself into sheets, has done so by
		// the next frame, so the pictures are read from the pages that print.
		const frame = requestAnimationFrame(() => {
			const pictures = [...sheetRef.current?.querySelectorAll('img') ?? []];
			const loaded = pictures.map((picture) => picture.decode().catch(() => undefined));

			Promise.all(loaded).then(() => window.print());
		});

		window.addEventListener('afterprint', listener);

		// The cleanup removes the listener when the sheet goes away, so a later print does not call onDone again, and
		// stops a print that has not started.
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('afterprint', listener);
		};
	}, []);

	// createPortal draws the sheet straight under <body>, outside the dashboard's layout, so the print stylesheet can
	// hide everything but the sheet.
	return createPortal(
		<div
			ref={sheetRef}
			className={classNames('print-sheet', className)}
		>
			{children}
		</div>,
		document.body,
	);
};

export default PrintSheet;
