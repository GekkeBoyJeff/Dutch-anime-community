// The back: on the member's own card the QR code that the stand scans; on anyone else's card (on Het team) what that
// person wrote about themselves.

import { create as createQrCode } from 'qrcode';

import { classNames } from '@/lib/classNames';

// A QR code as one SVG path: `size` squares wide and high, the dark squares in `path`.
type QrCodeDrawing = {
	size: number;
	path: string;
};

// Draws the QR code of a text, one unit per square.
export const drawQrCode = (text: string): QrCodeDrawing => {
	const { modules } = createQrCode(text, { errorCorrectionLevel: 'M' });
	const squares: string[] = [];

	for (let row = 0; row < modules.size; row += 1) {
		for (let column = 0; column < modules.size; column += 1) {
			if (modules.get(row, column)) {
				squares.push(`M${column} ${row}h1v1h-1z`);
			}
		}
	}

	return {
		size: modules.size,
		path: squares.join(''),
	};
};

type MemberCardBackProps = {
	// The QR code of the member's own card. Defaults to none: someone else's card, which shows what they wrote.
	qrCode?: QrCodeDrawing;
	// The member's name, in the QR code's name for a screen reader.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// What the member wrote about themselves. Defaults to none.
	about?: string;
};

const MemberCardBack = ({
	qrCode,
	name,
	handle,
	about,
}: MemberCardBackProps) => {
	if (!qrCode) {
		return (
			<>
				<p className={classNames('member-card-about', !about && 'is-empty')}>
					{about || 'Nog niets over zichzelf geschreven.'}
				</p>
				<p className="member-card-handle">{handle}</p>
			</>
		);
	}

	return (
		<>
			<div
				className="member-card-qr"
				data-colorset="white"
			>
				<svg
					viewBox={`0 0 ${qrCode.size} ${qrCode.size}`}
					role="img"
					aria-label={`QR-code van de kaart van ${name}`}
					className="member-card-qr-image"
				>
					<path
						d={qrCode.path}
						fill="currentColor"
					/>
				</svg>
			</div>
			<p className="member-card-scan">
				Laat je kaart scannen bij de
				{' '}
				<span className="member-card-keep">DAC-stand.</span>
			</p>
			<p className="member-card-handle">{handle}</p>
			<p className="member-card-scan-note">Elke scan telt als standbezoek.</p>
		</>
	);
};

export default MemberCardBack;
