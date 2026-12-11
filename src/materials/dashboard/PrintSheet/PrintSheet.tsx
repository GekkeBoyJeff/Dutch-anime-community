'use client';

// PrintSheet is one or more A4 pages printed without a pdf package: the pages are drawn as HTML straight under <body>,
// the browser's print dialog opens (where "Opslaan als pdf" makes the file), and a print stylesheet hides the rest.
// It runs in the browser ('use client') because printing and the print dialog only exist there.

import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import { classNames } from '@/lib/classNames';

export type PrintSheetProps = {
	// What goes on paper: the A4 page or pages.
	children: ReactNode;
	// Called once the print dialog closes, printed or not, to take the sheet away again.
	onDone: () => void;
	// The class of the module's own print styles ('year-overview-print', 'survey-export-dialog-print').
	className?: string;
};

// "Geld" prints the claims to pay with their receipts and the year overview with it; "Enquêtes" prints a survey's
// results. Mount it to print: it opens the dialog once its pictures have loaded, so the receipts are on paper too.
const PrintSheet = ({
	children,
	onDone,
	className,
}: PrintSheetProps) => {
	const sheetRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const pictures = [...sheetRef.current?.querySelectorAll('img') ?? []];
		const loaded = pictures.map((picture) => picture.decode().catch(() => undefined));

		Promise.all(loaded).then(() => window.print());
		window.addEventListener('afterprint', onDone);

		// The cleanup removes the listener when the sheet goes away, so a later print does not call onDone again.
		return () => window.removeEventListener('afterprint', onDone);
	}, [onDone]);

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
