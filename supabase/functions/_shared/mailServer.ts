// What: what mail-sync and mail-attachment share about the mail server: the mailboxes in their secrets, one IMAP
// session with a mailbox, working in one of its folders, whether a mailbox is paused, and how to tell a refused sign-in
// from another error.
// Why: both sign in to the same mailboxes with the same secrets, both must respect mail-sync's pause after a refused
// sign-in, and IMAP lets a session work in one folder at a time, so every step takes the folder it needs and lets go.
// Use: await withMailServer(settings, (client) => withFolder(client, 'INBOX', { readOnly: true }, () => client.fetch(…)));

import { ImapFlow } from 'npm:imapflow@2.10.0';

// One numbered pair of secrets: MAIL_ADDRESS_<number> and MAIL_PASSWORD_<number>.
export type MailAccount = {
	number: number;
	address: string;
	password: string | undefined;
};

// What the mail server needs to sign in as one mailbox.
export type MailSettings = {
	host: string;
	user: string;
	password: string;
};

// Reads MAIL_ADDRESS_1 with MAIL_PASSWORD_1, MAIL_ADDRESS_2 with MAIL_PASSWORD_2 and so on, in their order. A pair
// without an address is left out.
export const readMailAccounts = (): MailAccount[] => {
	const secrets = Deno.env.toObject();
	const accounts: MailAccount[] = [];

	for (const [name, value] of Object.entries(secrets)) {
		const number = name.match(/^MAIL_ADDRESS_(\d+)$/)?.[1];
		const address = value.trim().toLowerCase();

		if (!number || !address) {
			continue;
		}

		accounts.push({
			number: Number(number),
			address,
			password: secrets[`MAIL_PASSWORD_${number}`],
		});
	}

	return accounts.toSorted((first, second) => first.number - second.number);
};

// Signs in to a mailbox over IMAP (port 993, TLS from the start: Edge Functions may not use ports 25 and 587), hands
// the client to `work`, and always signs out. A refused sign-in throws, as isLoginFailure recognises.
export const withMailServer = async <Result>(settings: MailSettings, work: (client: ImapFlow) => Promise<Result>): Promise<Result> => {
	const client = new ImapFlow({
		host: settings.host,
		port: 993,
		secure: true,
		auth: {
			user: settings.user,
			pass: settings.password,
		},
		logger: false,
	});

	await client.connect();

	try {
		return await work(client);
	} finally {
		await client.logout();
	}
};

// Opens one folder of the mailbox (read-only when nothing in it changes), runs `work` in it, and always lets go of it.
export const withFolder = async <Result>(client: ImapFlow, path: string, options: { readOnly: boolean }, work: () => Promise<Result>): Promise<Result> => {
	const lock = await client.getMailboxLock(path, options);

	try {
		return await work();
	} finally {
		lock.release();
	}
};

// Whether mail-sync skips the mailbox for now, after a refused sign-in: every failed sign-in counts towards the mail
// server blocking the address.
export const isPaused = (mailbox: { paused_until: string | null }): boolean => mailbox.paused_until !== null && new Date(mailbox.paused_until) > new Date();

// ImapFlow marks a refused sign-in with authenticationFailed, nodemailer with the code EAUTH.
export const isLoginFailure = (error: unknown): boolean => {
	if (typeof error !== 'object' || error === null) {
		return false;
	}

	const { authenticationFailed, code } = error as { authenticationFailed?: boolean; code?: string };

	return authenticationFailed === true || code === 'EAUTH';
};
