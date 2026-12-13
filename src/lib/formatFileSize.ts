// What: how large a file is, as the dashboard writes it: "880 kB" below a megabyte, "2,4 MB" from there.
// Why: a mail's attachments and a convention's documents both show their size, and must read the same.
// Use: formatFileSize(document.sizeBytes)

const KILOBYTES = new Intl.NumberFormat('nl-NL', {
	style: 'unit',
	unit: 'kilobyte',
	maximumFractionDigits: 0,
});

const MEGABYTES = new Intl.NumberFormat('nl-NL', {
	style: 'unit',
	unit: 'megabyte',
	maximumFractionDigits: 1,
});

// A kilobyte is a thousand bytes here, as in the sizes a computer shows for a file.
const BYTES_PER_KILOBYTE = 1000;
const BYTES_PER_MEGABYTE = 1000 * 1000;

export const formatFileSize = (bytes: number): string => {
	if (bytes < BYTES_PER_MEGABYTE) {
		return KILOBYTES.format(bytes / BYTES_PER_KILOBYTE);
	}

	return MEGABYTES.format(bytes / BYTES_PER_MEGABYTE);
};
