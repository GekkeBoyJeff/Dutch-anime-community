// The documents of a convention's editions, under its tab "Documenten" and in "Bestanden" on its "Overzicht": loading
// them, opening and downloading their files, and uploading, renaming, moving, marking for the staff and removing them.
// Each is a row of convention_documents with its file in the private Storage bucket convention-documents. Cons reads
// every document and with edit access changes them; the event team and the staff of an edition read the ones marked for
// the staff (RLS on the rows, and on the files through their rows). A document that goes with its convention or its
// edition leaves its file behind, which the nightly clean-up removes.

import { useQueryClient } from '@tanstack/react-query';

import type { Person } from '@/data/loadPeople';
import { getSupabase } from '@/data/supabase';
import { useSave, useSaveSwitch } from '@/data/useSave';
import { downloadFile } from '@/lib/downloadFile';
import { notify } from '@/lib/notify';
import { loadConsPeople } from '@/modules/cons/data/consPeople';
import type { ConventionEdition } from '@/modules/cons/data/conventions';
import { conventionQuery } from '@/modules/cons/data/conventions';

// The private bucket that holds the documents' files, so a contract or an invoice opens only through a signed link.
// Every upload, link and removal names it through this one constant, because storage.from() does not check the name.
const CONVENTION_DOCUMENTS_BUCKET = 'convention-documents' as const;

// What the bucket takes: a PDF, a Word file or a photo, as the field to upload accepts them.
export const CONVENTION_DOCUMENT_TYPES = [
	'application/pdf',
	'application/msword',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/heic',
].join(',');

// The largest file the bucket takes, in bytes: 10 MB.
export const CONVENTION_DOCUMENT_MAX_SIZE = 10 * 1024 * 1024;

// One document of an edition, as "Documenten" and "Bestanden" show it.
export type ConventionDocument = {
	id: number;
	// The edition it belongs to.
	eventId: number;
	// The name the list shows: "Plattegrond hal 7.pdf".
	name: string;
	// Where its file is in the bucket.
	storagePath: string;
	sizeBytes: number;
	// Whether the staff of its edition reads it, under "Informatie".
	isForStaff: boolean;
	createdAt: string;
	// Who uploaded it. Defaults to none: a member who is gone.
	uploadedBy?: Person;
};

// A link to a file that works for a minute: long enough to open or save it, too short to pass on.
const LINK_LIFETIME = 60;

// The file types a browser tab shows by itself; a Word file or a HEIC photo is saved instead.
const TAB_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

// The documents of these editions, newest first, with who uploaded each, for the convention's page (loaded with it in
// conventions.ts). RLS leaves out what this member may not read. No editions, no request.
export const loadConventionDocuments = async (eventIds: number[]): Promise<ConventionDocument[]> => {
	if (eventIds.length === 0) {
		return [];
	}

	const { data } = await getSupabase()
		.from('convention_documents')
		.select('*')
		.in('event_id', eventIds)
		.order('created_at', { ascending: false })
		.throwOnError();
	const people = await loadConsPeople(data.map((row) => row.uploaded_by));

	return data.map((row) => ({
		id: row.id,
		eventId: row.event_id,
		name: row.name,
		storagePath: row.storage_path,
		sizeBytes: row.size_bytes,
		isForStaff: row.is_for_staff,
		createdAt: row.created_at,
		uploadedBy: row.uploaded_by === null ? undefined : people.get(row.uploaded_by),
	}));
};

// Saves a document's file under its own name: the button at the end of its row, and a click on a file a tab cannot
// show. A toast says when it could not.
export const downloadConventionDocument = async (document: ConventionDocument): Promise<void> => {
	try {
		const { data } = await getSupabase().storage.from(CONVENTION_DOCUMENTS_BUCKET).throwOnError().download(document.storagePath);

		// data is typed as possibly null even with throwOnError(); without a file it threw above.
		if (data) {
			downloadFile(data, document.name);
		}
	} catch {
		notify({
			type: 'error',
			title: 'Het bestand is niet gedownload. Probeer het opnieuw.',
		});
	}
};

// Opens a document's file in a new tab through a signed link, a click on its name; a file a tab cannot show is saved
// instead. A toast says when it could not.
export const openConventionDocument = async (document: ConventionDocument): Promise<void> => {
	const extension = document.storagePath.split('.').pop()?.toLowerCase() ?? '';

	if (!TAB_EXTENSIONS.includes(extension)) {
		await downloadConventionDocument(document);
		return;
	}

	// The tab opens at the click itself, while the link is still on its way: a browser lets only a click open a tab.
	const tab = window.open('', '_blank');

	try {
		const { data } = await getSupabase()
			.storage
			.from(CONVENTION_DOCUMENTS_BUCKET)
			.throwOnError()
			.createSignedUrl(document.storagePath, LINK_LIFETIME);

		// data is typed as possibly null even with throwOnError(); without a link it threw above.
		tab?.location.replace(data?.signedUrl ?? '');
	} catch {
		tab?.close();
		notify({
			type: 'error',
			title: 'Het bestand is niet geopend. Probeer het opnieuw.',
		});
	}
};

// The files dropped or chosen, and the edition they go to.
type NewConventionDocuments = {
	edition: ConventionEdition;
	files: File[];
};

// Uploads one file into the folder of its edition under a random name, as it is (a floor plan must stay sharp), and
// writes its document; when the document is refused, the file it just uploaded goes again.
const uploadConventionDocument = async (eventId: number, file: File): Promise<void> => {
	const extension = file.name.split('.').pop()?.toLowerCase();
	const path = `${eventId}/${crypto.randomUUID()}.${extension}`;

	await getSupabase().storage.from(CONVENTION_DOCUMENTS_BUCKET).throwOnError().upload(path, file, { contentType: file.type });

	try {
		await getSupabase()
			.from('convention_documents')
			.insert({
				event_id: eventId,
				name: file.name,
				storage_path: path,
				size_bytes: file.size,
			})
			.throwOnError();
	} catch (insertError) {
		// The removal's own error is not checked: the save failed either way, and the nightly clean-up removes a file
		// that no document points at.
		await getSupabase().storage.from(CONVENTION_DOCUMENTS_BUCKET).remove([path]);
		throw insertError;
	}
};

// The drop area under "Documenten": each file becomes a document of the edition, one after the other. Loads again after
// a failure too, because the files before it are saved. No toast when it works: the files appear in the list.
export const useUploadConventionDocuments = () => useSave({
	save: async ({ edition, files }: NewConventionDocuments) => {
		for (const file of files) {
			await uploadConventionDocument(edition.eventId, file);
		}
	},
	failure: 'Uploaden lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
	refreshAfterFailure: true,
});

// The document and the name typed for it in "Naam wijzigen".
type ConventionDocumentRename = {
	document: ConventionDocument;
	name: string;
};

// "Naam wijzigen" in a document's ⋯ menu: only the name the list shows, never the file.
export const useRenameConventionDocument = () => useSave({
	save: ({ document, name }: ConventionDocumentRename) => getSupabase()
		.from('convention_documents')
		.update({ name: name.trim() })
		.eq('id', document.id)
		.throwOnError(),
	success: 'Opgeslagen.',
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});

// The document and the edition it moves to.
type ConventionDocumentMove = {
	document: ConventionDocument;
	edition: ConventionEdition;
};

// "Naar een andere editie" in a document's ⋯ menu: the document belongs to that edition from then on, also for its
// staff; its file stays where it is.
export const useMoveConventionDocument = () => useSave({
	save: ({ document, edition }: ConventionDocumentMove) => getSupabase()
		.from('convention_documents')
		.update({ event_id: edition.eventId })
		.eq('id', document.id)
		.throwOnError(),
	success: ({ document, edition }) => `${document.name} staat nu bij ${edition.name}.`,
	failure: 'Verplaatsen lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});

// The document, and whether its staff reads it from now on.
type ConventionDocumentForStaff = {
	documentId: number;
	isForStaff: boolean;
};

const setDocumentForStaff = async ({ documentId, isForStaff }: ConventionDocumentForStaff): Promise<void> => {
	await getSupabase().from('convention_documents').update({ is_for_staff: isForStaff }).eq('id', documentId).throwOnError();
};

// "Staff ziet dit" in a document's ⋯ menu. It saves by itself: the switch moves at once in the loaded convention and
// goes back with a toast when saving fails.
export const useSetDocumentForStaff = (conventionId: number) => {
	const queryClient = useQueryClient();
	const { queryKey } = conventionQuery(conventionId);

	// Puts the switch of one document in the loaded convention.
	const showForStaff = (documentId: number, isForStaff: boolean) => queryClient.setQueryData(queryKey, (loaded) => loaded && {
		...loaded,
		documents: loaded.documents.map((document) => (document.id === documentId
			? {
				...document,
				isForStaff,
			}
			: document)),
	});

	return useSaveSwitch({
		queryKey,
		mutationKey: [...queryKey, 'documents-for-staff'],
		save: setDocumentForStaff,
		show: ({ documentId, isForStaff }: ConventionDocumentForStaff, isBack) => showForStaff(documentId, isBack ? !isForStaff : isForStaff),
		failure: 'Opslaan lukte niet. Probeer het opnieuw.',
		refresh: ['cons'],
	});
};

// "Verwijderen" in a document's ⋯ menu: the document, then its file. The file's error is not checked: no document points
// at it any more, so it is shown nowhere, and the nightly clean-up removes what is left.
export const useRemoveConventionDocument = () => useSave({
	save: async (document: ConventionDocument) => {
		await getSupabase().from('convention_documents').delete().eq('id', document.id).throwOnError();
		await getSupabase().storage.from(CONVENTION_DOCUMENTS_BUCKET).remove([document.storagePath]);
	},
	success: (document) => `${document.name} is verwijderd.`,
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});
