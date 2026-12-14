// Storybook stories for MailHtml: a mail from Outlook with its signature in a table and the logo in it as a part of the
// mail (Default); a mail with a picture on the web, which comes through mail-image (WebPicture); and a mail full of
// script, which shows that none of it runs (Script). Mock Service Worker answers mail-attachment and mail-image with a
// picture drawn on the spot, as plain bytes, the way both functions answer.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { expect, waitFor } from 'storybook/test';

import MailHtml from './MailHtml';

// A picture drawn on the spot, as the bytes a function answers with: a colour with a word on it.
const drawPicture = async (width: number, height: number, colour: string, word: string, type: string) => {
	const canvas = new OffscreenCanvas(width, height);
	const context = canvas.getContext('2d');

	if (context) {
		context.fillStyle = colour;
		context.fillRect(0, 0, width, height);
		context.fillStyle = '#ffffff';
		context.font = `600 ${Math.round(Math.min(height / 3, (1.5 * width) / word.length))}px sans-serif`;
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.fillText(word, width / 2, height / 2);
	}

	const picture = await canvas.convertToBlob({ type });

	return picture.arrayBuffer();
};

// mail-attachment sends a part of a mail as plain bytes; its row says it is a PNG.
const MAIL_PART = http.post('*/functions/v1/mail-attachment', async () => HttpResponse.arrayBuffer(await drawPicture(192, 144, '#E30613', 'VC', 'image/png'), {
	headers: { 'Content-Type': 'application/octet-stream' },
}));

// mail-image sends a picture from the web as plain bytes too, once it checked it is one.
const WEB_PICTURE = http.post('*/functions/v1/mail-image', async () => HttpResponse.arrayBuffer(await drawPicture(1120, 480, '#1F3864', 'Voorbeeldcon 2027', 'image/jpeg'), {
	headers: { 'Content-Type': 'application/octet-stream' },
}));

// The logo in the signature: a part of the mail, which its HTML points at by Content-ID.
const SIGNATURE_LOGO = {
	id: 61,
	file_name: 'image001.png',
	content_type: 'image/png',
	size_bytes: 151000,
	storage_path: null,
	content_id: 'image001.png@01DB4E1A.5B3C2D10',
};

// A mail from Outlook as mail-sync stores it: the lines of Word's paragraphs, then the signature in a table with the
// logo beside the name.
const OUTLOOK_MAIL = '<div class="WordSection1"><p class="MsoNormal">Hallo,</p><p class="MsoNormal"> </p><p class="MsoNormal">Bedankt voor jullie aanmelding. Jullie staan op plek B12, bij de ingang van hal 2. Opbouwen kan vanaf vrijdag 14:00.</p><p class="MsoNormal"> </p><p class="MsoNormal">Met vriendelijke groet,</p><p class="MsoNormal"> </p><table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr><td width="104" valign="top" style="width:78.0pt;padding:0cm 5.4pt 0cm 0cm"><p class="MsoNormal"><img width="96" height="72" style="width:1.0in;height:.75in" alt="Logo Voorbeeldcon" src="cid:image001.png@01DB4E1A.5B3C2D10" /></p></td><td width="320" valign="top" style="width:240.0pt;border:none;border-left:solid #E30613 1.5pt;padding:0cm 5.4pt 0cm 8.0pt"><p class="MsoNormal"><b><span style="font-size:10.0pt;font-family:&quot;Arial&quot;,sans-serif;color:#1F3864">Name Surname</span></b></p><p class="MsoNormal"><span style="font-size:9.0pt;font-family:&quot;Arial&quot;,sans-serif;color:#595959">Standhouders &amp; partners</span></p><p class="MsoNormal"><span style="font-size:9.0pt;font-family:&quot;Arial&quot;,sans-serif;color:#595959">T: 012 345 6789</span></p><p class="MsoNormal"><span style="font-size:9.0pt;font-family:&quot;Arial&quot;,sans-serif"><a href="https://www.example.org/" target="_blank" rel="noopener noreferrer"><span style="color:#0563C1">www.example.org</span></a></span></p></td></tr></table><p class="MsoNormal"> </p><p class="MsoNormal"><span style="font-size:7.5pt;font-family:&quot;Arial&quot;,sans-serif;color:#808080">Dit bericht is uitsluitend bestemd voor de geadresseerde.</span></p></div>';

// A newsletter-like mail with a picture on the web above its text.
const WEB_PICTURE_MAIL = '<div style="font-family:Helvetica,Arial,sans-serif"><p><img src="https://images.example.org/voorbeeldcon-2027.jpg" width="560" alt="De hal van Voorbeeldcon" /></p><h2 style="color:#E30613">De plattegrond van 2027 staat klaar</h2><p>Dit jaar staan de standhouders in hal 2 en hal 3. Bekijk de vrije plekken op <a href="https://www.example.org/plattegrond" target="_blank" rel="noopener noreferrer">onze site</a>.</p></div>';

// A mail that tries every way to run something, as an attacker would write it straight into the database, past
// mail-sync's cleaning. The frame runs none of it.
const SCRIPT_MAIL = '<p>Deze mail probeert script te draaien. Er gebeurt niets.</p><script>parent.document.body.dataset.mailScript = "script"</script><img src="data:image/png;base64,kapot" onerror="parent.document.body.dataset.mailScript = \'onerror\'" alt="Kapot plaatje"><svg onload="parent.document.body.dataset.mailScript = \'svg\'"></svg><a href="javascript:parent.document.body.dataset.mailScript = \'link\'">Een link met script</a><iframe src="javascript:parent.document.body.dataset.mailScript = \'frame\'"></iframe><style>@import url(https://tracker.example/open.css);</style>';

const meta: Meta<typeof MailHtml> = {
	title: 'Dashboard/Messages/MailHtml',
	component: MailHtml,
	parameters: {
		layout: 'padded',
		msw: [MAIL_PART, WEB_PICTURE],
		docs: {
			description: {
				component: 'A mail that came in, as its sender made it, in the bubble of an open conversation in "Berichten": its HTML as mail-sync cleaned it, in a frame in which nothing can run and that loads nothing from the web, as high as the mail and in the type of the bubble. Its pictures come through DAC\'s own server: a part of the mail (cid:) from the mailbox through mail-attachment, a picture on the web through mail-image, so the sender never sees who opens the mail. The quote of an earlier mail is cut before it gets here (cutQuotedHtml).',
			},
			story: {
				inline: false,
				height: '480px',
			},
		},
	},
	args: {
		mailId: 801,
		html: OUTLOOK_MAIL,
		pictures: [SIGNATURE_LOGO],
	},
};

export default meta;

type Story = StoryObj<typeof MailHtml>;

export const Default: Story = {};

export const WebPicture: Story = {
	args: {
		html: WEB_PICTURE_MAIL,
		pictures: [],
	},
};

// Waits for the mail in the frame, then checks that nothing in it ran: every way the mail tries would set a flag on
// this page.
export const Script: Story = {
	args: {
		html: SCRIPT_MAIL,
		pictures: [],
	},
	play: async ({ canvas }) => {
		const frame = await canvas.findByTitle<HTMLIFrameElement>('Inhoud van de mail');

		await waitFor(() => expect(frame.contentDocument?.body.textContent).toContain('Er gebeurt niets.'));
		await expect(document.body.dataset.mailScript).toBeUndefined();
	},
};
