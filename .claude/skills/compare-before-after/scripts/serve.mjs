// What: serves a folder, a built Storybook or the site's out/, on 127.0.0.1 at a port until it is stopped. A folder in
// the address gives its index.html, so /dashboard/leden/ and /dashboard/leden are the page of out/dashboard/leden/.
// Why: capture.mjs and the browser ask for many files at once, from two browsers too; python3 -m http.server drops
// some of them then, and a page that missed a file is captured as one that did not load.
// Use: node serve.mjs <folder> <port>   stop it by its process id when the captures are done
//      Exit code 2: wrong use.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const [folder, port] = process.argv.slice(2);

if (!folder || !port) {
	console.error('Use: node serve.mjs <folder> <port>');
	process.exit(2);
}

const root = resolve(folder);
const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.webmanifest': 'application/manifest+json; charset=utf-8',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.webp': 'image/webp',
	'.ico': 'image/x-icon',
	'.woff2': 'font/woff2',
	'.mp4': 'video/mp4',
};

createServer((request, response) => {
	try {
		let file = join(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));

		// An encoded "../" would reach outside the folder.
		if (file !== root && !file.startsWith(`${root}${sep}`)) {
			throw new Error('outside the folder');
		}

		if (statSync(file).isDirectory()) {
			file = join(file, 'index.html');
		}

		response.writeHead(200, {
			'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
			'content-length': statSync(file).size,
		});
		createReadStream(file).pipe(response);
	} catch {
		response.writeHead(404).end();
	}
}).listen(Number(port), '127.0.0.1', () => console.log(`serving ${root} on http://localhost:${port}`));
