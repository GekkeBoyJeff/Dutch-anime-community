// The answers that more than one Edge Function gives: a status alone, an error with its message, and a file.

export const statusResponse = (status: string, httpStatus: number): Response => Response.json({ status }, { status: httpStatus });

export const errorResponse = (message: string | undefined): Response => Response.json({ status: 'error', message }, { status: 500 });

// A file as plain bytes. The headers are for whoever opens this answer straight in a browser: save it, never guess its
// type, and run nothing in it, because a file from a stranger (HTML, SVG) could carry script.
export const fileResponse = (bytes: Uint8Array): Response => new Response(bytes, {
	headers: {
		'Content-Type': 'application/octet-stream',
		'Content-Disposition': 'attachment',
		'X-Content-Type-Options': 'nosniff',
		'Content-Security-Policy': 'sandbox',
	},
});
