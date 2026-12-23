// Edge Function mail-image: hands one picture from the web that a mail shows to the dashboard, fetched by this server.
// A mail that came in shows in "Berichten" with its pictures (MailHtml); a picture on the web is never loaded by the
// member's browser, so its sender sees neither the member's address nor their browser, only this server asking for it.
// Called with POST { mail_id, url }: the mail's row and the picture's address as the mail's HTML has it.
//
// Who may: the caller's own session token (auth: 'user'), and the mail is looked up with the caller's own client, so
// RLS decides, as for mail-attachment: whoever may use the mailbox finds its mail (private.can_use_mailbox), the Oyabun
// that of a form's conversation (private.can_use_forms), anyone else nothing. Only one of the first MAX_WEB_PICTURES
// pictures that mail's stored HTML shows is fetched, so the function fetches nothing else for anyone.
//
// What it fetches: only over https, from a named host on the usual port whose every address is a public one, never an
// IP address, localhost or a name without a dot; at most 3 redirects, each checked the same; within 10 seconds; at most
// 5 MB; and only a picture of one of PICTURE_SIGNATURES's kinds, by the type the other server gives and by how the file
// itself begins.
//
// Answers with the picture's bytes as application/octet-stream, as mail-attachment does, so supabase-js hands them over
// as a Blob. Or with JSON { status }:
//   bad_request    the body has no numeric mail_id or no url
//   not_found      no such mail, not one the caller may read, or not a picture that mail shows
//   refused        the address is not one this function fetches, or redirects too often
//   not_a_picture  the other server answered with something that is not a picture of an allowed kind
//   too_large      the picture is larger than 5 MB
//   failed         the other server refused, or did not answer in time
//   error          the database refused something

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import sanitizeHtml from 'npm:sanitize-html@2.18.2';

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10000;
const MAX_BYTES = 5 * 1024 * 1024;

// The most pictures from the web of one mail this function fetches, the first ones its HTML shows: mail-sync keeps no
// more than these in a mail (MAX_WEB_PICTURES in mail-sync/serverChanges.ts).
const MAX_WEB_PICTURES = 30;

const WEB_PREFIX = /^https:/i;

// Whether a file begins with these characters from a place on, read as bytes.
const startsWith = (bytes: Uint8Array, offset: number, text: string): boolean => String.fromCharCode(...bytes.subarray(offset, offset + text.length)) === text;

// The kinds of picture this function hands over, each with how its file begins: pictures that only show and never run
// anything (no SVG). A picture must name one of these kinds and begin as one of them.
const PICTURE_SIGNATURES: Record<string, (bytes: Uint8Array) => boolean> = {
	'image/png': (bytes) => startsWith(bytes, 0, '\x89PNG\r\n\x1a\n'),
	'image/jpeg': (bytes) => startsWith(bytes, 0, '\xff\xd8\xff'),
	'image/gif': (bytes) => startsWith(bytes, 0, 'GIF8'),
	'image/webp': (bytes) => startsWith(bytes, 0, 'RIFF') && startsWith(bytes, 8, 'WEBP'),
	'image/avif': (bytes) => startsWith(bytes, 4, 'ftypavif') || startsWith(bytes, 4, 'ftypavis'),
	'image/bmp': (bytes) => startsWith(bytes, 0, 'BM'),
};

const statusResponse = (status: string, httpStatus: number): Response => Response.json({ status }, { status: httpStatus });

// The first MAX_WEB_PICTURES pictures from the web a mail's stored HTML shows, as its <img> elements have them.
// mail-sync cleaned that HTML with sanitize-html, so the same parser reads it the same way.
const findWebPictures = (html: string): Set<string> => {
	const addresses = new Set<string>();

	sanitizeHtml(html, {
		allowedTags: [],
		allowedAttributes: {},
		transformTags: {
			img: (tagName: string, attribs: Record<string, string>) => {
				if (attribs.src && WEB_PREFIX.test(attribs.src) && addresses.size < MAX_WEB_PICTURES) {
					addresses.add(attribs.src);
				}

				return {
					tagName,
					attribs,
				};
			},
		},
	});

	return addresses;
};

// Whether an IPv4 address is one on the internet: not "this network" (0/8), private (10/8, 172.16/12, 192.168/16),
// loopback (127/8), link-local (169.254/16), shared by a provider (CGNAT, 100.64/10), set apart for the IETF, for
// documentation or for benchmarks (192.0.0/24, 192.0.2/24, 192.88.99/24, 198.18/15, 198.51.100/24, 203.0.113/24),
// multicast or reserved (224/3).
const isPublicIpv4 = (address: string): boolean => {
	const [first, second, third] = address.split('.').map(Number);
	const isPrivate = first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
	const isLocal = first === 0 || first === 127 || (first === 169 && second === 254);
	const isShared = first === 100 && second >= 64 && second <= 127;
	const isSetApart = (first === 192 && second === 0 && (third === 0 || third === 2))
		|| (first === 192 && second === 88 && third === 99)
		|| (first === 198 && (second === 18 || second === 19))
		|| (first === 198 && second === 51 && third === 100)
		|| (first === 203 && second === 0 && third === 113);

	return !isPrivate && !isLocal && !isShared && !isSetApart && first < 224;
};

// An IPv6 address as its eight numbers of 16 bits, also when it is written short (::) or ends in an IPv4 address.
const toIpv6Groups = (address: string): number[] => {
	const ipv4 = address.match(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
	let text = address.toLowerCase();

	if (ipv4) {
		const [first, second, third, fourth] = ipv4.slice(1).map(Number);

		text = `${text.slice(0, ipv4.index ?? 0)}${((first << 8) | second).toString(16)}:${((third << 8) | fourth).toString(16)}`;
	}

	const [head, tail] = text.split('::');
	const headGroups = head ? head.split(':') : [];
	const tailGroups = tail ? tail.split(':') : [];
	const missingGroups = text.includes('::') ? 8 - headGroups.length - tailGroups.length : 0;
	const groups = [...headGroups, ...Array<string>(Math.max(missingGroups, 0)).fill('0'), ...tailGroups];

	return groups.map((group) => parseInt(group, 16));
};

// Whether an IPv6 address is one on the internet. Only the global block (2000::/3) counts, without what is set apart in
// it: the IETF's own addresses with Teredo, ORCHID and benchmarks (2001::/23), documentation (2001:db8::/32, 3fff::/20)
// and 6to4 (2002::/16), whose IPv4 inside cannot be trusted. Everything outside it (unspecified, loopback, IPv4 written
// the old way, link-local, unique local, multicast, NAT64's local block) is refused; only an IPv4 address mapped into
// IPv6 (::ffff:0:0/96) or translated by NAT64 (64:ff9b::/96) is let through, when that IPv4 address is public.
const isPublicIpv6 = (address: string): boolean => {
	const groups = toIpv6Groups(address);
	const [first, second] = groups;

	if (groups.length !== 8 || groups.some(Number.isNaN)) {
		return false;
	}

	const isMappedIpv4 = groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff;
	const isTranslatedIpv4 = first === 0x64 && second === 0xff9b && groups.slice(2, 6).every((group) => group === 0);

	if (isMappedIpv4 || isTranslatedIpv4) {
		return isPublicIpv4(`${groups[6] >> 8}.${groups[6] & 0xff}.${groups[7] >> 8}.${groups[7] & 0xff}`);
	}

	const isGlobal = (first & 0xe000) === 0x2000;
	const isIetf = first === 0x2001 && second < 0x0200;
	const isDocumentation = (first === 0x2001 && second === 0x0db8) || (first === 0x3fff && second < 0x1000);
	const isSixToFour = first === 0x2002;

	return isGlobal && !isIetf && !isDocumentation && !isSixToFour;
};

// Whether every address a host name has is on the internet, by asking DNS for its IPv4 and IPv6 addresses. A name
// without any address, or that cannot be looked up, is refused. fetch() asks DNS again when it connects, so a server
// that answers this question with a public address and the next with an inside one (DNS rebinding) still gets
// through; that stays possible and is accepted here, because what it reaches is blind and small: a GET over https on
// port 443, which an inside service must answer with a valid certificate for that name and with the bytes of a picture
// of an allowed kind, before anything comes back.
const hasPublicAddresses = async (host: string, signal: AbortSignal): Promise<boolean> => {
	const answers = await Promise.allSettled([Deno.resolveDns(host, 'A', { signal }), Deno.resolveDns(host, 'AAAA', { signal })]);
	const ipv4 = answers[0].status === 'fulfilled' ? answers[0].value : [];
	const ipv6 = answers[1].status === 'fulfilled' ? answers[1].value : [];

	return ipv4.length + ipv6.length > 0 && ipv4.every(isPublicIpv4) && ipv6.every(isPublicIpv6);
};

// Whether this function fetches from an address. Over https only, on its usual port and without a name and password in
// it. Never an IP address: a mail names the server of a picture. Never localhost, nor a name without a dot, which only a
// network on the inside knows; and only a name whose every address is public.
const isFetchedAddress = async (address: URL, signal: AbortSignal): Promise<boolean> => {
	const host = address.hostname.replace(/\.$/, '').toLowerCase();

	if (address.protocol !== 'https:' || address.port !== '' || address.username !== '' || address.password !== '') {
		return false;
	}

	// The URL parser writes every IPv4 address as four numbers with dots, also one written in hex or shortened, and an
	// IPv6 address in square brackets.
	if (host.startsWith('[') || /^[\d.]+$/.test(host)) {
		return false;
	}

	if (!host.includes('.') || host === 'localhost' || host.endsWith('.localhost')) {
		return false;
	}

	return hasPublicAddresses(host, signal);
};

// Asks for the picture, following at most MAX_REDIRECTS redirects, each to an address checked again before it is asked.
// Returns the answer that is not a redirect, or 'refused'.
const askForPicture = async (address: URL, signal: AbortSignal): Promise<Response | 'refused'> => {
	let current = address;

	for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
		if (!await isFetchedAddress(current, signal)) {
			return 'refused';
		}

		const response = await fetch(current, {
			redirect: 'manual',
			signal,
			headers: { Accept: Object.keys(PICTURE_SIGNATURES).join(', ') },
		});
		const location = response.headers.get('Location');

		if (response.status < 300 || response.status > 399 || !location) {
			return response;
		}

		await response.body?.cancel();

		if (!URL.canParse(location, current)) {
			return 'refused';
		}

		current = new URL(location, current);
	}

	return 'refused';
};

// The bytes of an answer, read until they are all in or until there are more than MAX_BYTES; null for too many.
const readPicture = async (response: Response): Promise<Uint8Array | null> => {
	if (Number(response.headers.get('Content-Length')) > MAX_BYTES) {
		await response.body?.cancel();
		return null;
	}

	const chunks: Uint8Array[] = [];
	let size = 0;

	// Leaving the loop early stops the download.
	for await (const chunk of response.body ?? []) {
		size += chunk.byteLength;

		if (size > MAX_BYTES) {
			return null;
		}

		chunks.push(chunk);
	}

	const bytes = new Uint8Array(size);
	let offset = 0;

	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}

	return bytes;
};

// Whether a file begins as a picture of one of the allowed kinds, whatever the other server called it.
const beginsAsPicture = (bytes: Uint8Array): boolean => Object.values(PICTURE_SIGNATURES).some((beginsAs) => beginsAs(bytes));

// The picture itself, or the status that says why not.
const fetchPicture = async (address: URL): Promise<Response> => {
	try {
		const response = await askForPicture(address, AbortSignal.timeout(TIMEOUT_MS));

		if (response === 'refused') {
			return statusResponse('refused', 403);
		}

		if (!response.ok) {
			await response.body?.cancel();
			return statusResponse('failed', 502);
		}

		const type = (response.headers.get('Content-Type') ?? '').split(';')[0].trim().toLowerCase();

		if (!(type in PICTURE_SIGNATURES)) {
			await response.body?.cancel();
			return statusResponse('not_a_picture', 415);
		}

		const bytes = await readPicture(response);

		if (!bytes) {
			return statusResponse('too_large', 413);
		}

		if (!beginsAsPicture(bytes)) {
			return statusResponse('not_a_picture', 415);
		}

		// A Response takes plain bytes. The headers are for whoever opens this answer straight in a browser: save it,
		// never guess its type, and run nothing in it.
		return new Response(bytes, {
			headers: {
				'Content-Type': 'application/octet-stream',
				'Content-Disposition': 'attachment',
				'X-Content-Type-Options': 'nosniff',
				'Content-Security-Policy': 'sandbox',
			},
		});
	} catch {
		// The time ran out, or the other server could not be reached.
		return statusResponse('failed', 502);
	}
};

export default {
	// auth: 'user': only a signed-in member may call this, with their own session token. withSupabase checks that token
	// before this code runs, answers the browser's CORS preflight, and hands over ctx.supabase, the client as that
	// member, so RLS applies to the lookup of the mail.
	fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
		const { mail_id: mailId, url: pictureAddress } = await req.json().catch(() => ({}));

		if (!Number.isInteger(mailId) || typeof pictureAddress !== 'string' || !URL.canParse(pictureAddress)) {
			return statusResponse('bad_request', 400);
		}

		const { data: mail, error } = await ctx.supabase
			.from('mail_messages')
			.select('html')
			.eq('id', mailId)
			.maybeSingle<{ html: string | null }>();

		// The database's own message stays in the function's log, never in the answer.
		if (error) {
			console.error(error);
			return statusResponse('error', 500);
		}

		if (!mail?.html || !findWebPictures(mail.html).has(pictureAddress)) {
			return statusResponse('not_found', 404);
		}

		return fetchPicture(new URL(pictureAddress));
	}),
};
