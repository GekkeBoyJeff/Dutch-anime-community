// What: saves a file the page made or loaded (a CSV, a calendar file, a drawing, a mail's attachment) under a name.
// Why: a browser saves a Blob only through a link that is clicked; written once, every download names and frees its
// file the same way.
// Use: downloadFile(new Blob([ics], { type: 'text/calendar' }), 'evenement.ics');

export const downloadFile = (file: Blob, fileName: string) => {
	const link = document.createElement('a');

	link.href = URL.createObjectURL(file);
	link.download = fileName;
	link.click();
	URL.revokeObjectURL(link.href);
};
