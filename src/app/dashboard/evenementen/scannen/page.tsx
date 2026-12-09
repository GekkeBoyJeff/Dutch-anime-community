'use client';

// 'use client' makes this page also run in the browser: it uses the phone's camera there.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { buildRosterUrl } from '@/lib/loadConvention';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import InlineError from '@/materials/components/InlineError/InlineError';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardRank } from '@/materials/components/MemberCard/MemberCard';
import { notify } from '@/materials/components/Notification/Notification';

import { scanCountQuery } from './_data/loadScanCount';
import { useScanCard } from './_data/useScanCard';
import type { ScanResult } from './_data/useScanCard';

import './badge-scan.scss';

// "Kaart scannen", at /dashboard/evenementen/scannen/?id=…, for the con's staff on a con day: the phone's camera over
// the whole screen and how many cards were scanned today. A member's card is +1 visit, once per con day, and a sheet
// shows their whole card; a banned member's visit counts as well, and the sheet says they are banned.

// The Shape Detection API: reads QR codes from a video frame in the browser itself. Chrome and Edge on Android, and
// Chrome on a Mac, have it; Safari and Firefox do not. TypeScript does not know it yet, so this is its shape.
type BarcodeDetector = {
	detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};

type BarcodeDetectorClass = new (options: { formats: string[] }) => BarcodeDetector;

// Reads the QR code in one frame of the video, or undefined when there is none.
type QrReader = (video: HTMLVideoElement) => Promise<string | undefined>;

// Makes the reader for this browser. With BarcodeDetector the browser reads the frame itself. Without it (Safari on an
// iPhone, Firefox) the frame is drawn on a canvas and read by jsQR, a small QR decoder in JavaScript. jsQR is loaded
// only then (a dynamic import), so browsers that do not need it never download it.
const makeQrReader = async (): Promise<QrReader> => {
	const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector;

	if (Detector) {
		const detector = new Detector({ formats: ['qr_code'] });

		return async (video) => (await detector.detect(video))[0]?.rawValue;
	}

	const { default: jsQR } = await import('jsqr');
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d', { willReadFrequently: true });

	return async (video) => {
		if (!context || video.videoWidth === 0) {
			return undefined;
		}

		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		context.drawImage(video, 0, 0);

		const frame = context.getImageData(0, 0, canvas.width, canvas.height);

		return jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })?.data;
	};
};

// What the camera is doing on a con day: reading cards, refused by the browser, or paused under a scan's result.
type CameraState =
	| { status: 'scanning' }
	| { status: 'no-camera' }
	| { status: 'result'; result: ScanResult };

// The code behind a card's QR: the member's card_token, a UUID.
const CARD_CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// How often a frame is read, in milliseconds: fast enough to feel instant, slow enough for an old phone.
const SCAN_INTERVAL = 300;

const BANNED_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// The database decides what a scan counts (scan_member_card); the page only reads the QR code, with makeQrReader().
const BadgeScanPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const videoRef = useRef<HTMLVideoElement>(null);
	const { own } = useDashboard();
	const scanCount = useQuery(scanCountQuery(eventId, own.id));
	const { mutateAsync: scanCard } = useScanCard(eventId, own.id);
	const [camera, setCamera] = useState<CameraState>({ status: 'scanning' });
	// A ref, not state: the timer reads it between frames without a new render, so a slow read never starts twice.
	const isBusy = useRef(false);
	// Today is a day of the con and the viewer is on its staff: the count has loaded as a number. Everything of a con day
	// (the count, the camera and its line) shows from then on, all at once, so nothing moves when the count arrives.
	const isConDay = typeof scanCount.data === 'number';
	const isNotConDay = scanCount.data === null;
	// The count did not load: a failure, said as one, never as a day without scanning.
	const hasCountFailed = scanCount.data === undefined && scanCount.isError;
	const isScanning = isConDay && camera.status === 'scanning';

	// useCallback keeps this function the same between renders, so the camera effect below, which depends on it, does
	// not restart.
	const handleCode = useCallback(async (code: string) => {
		if (!CARD_CODE.test(code)) {
			notify({
				title: 'Dit is geen DAC-kaart.',
				type: 'error',
			});
			return;
		}

		// A scan that failed is said in a toast by useScanCard, and the camera reads on.
		const result = await scanCard(code).catch(() => undefined);

		if (result) {
			setCamera({
				status: 'result',
				result,
			});
		}
	}, [scanCard]);

	// The camera, while scanning: the back camera of the phone into the video, and every SCAN_INTERVAL one frame to the
	// QR reader. The camera stops when the sheet opens or the page closes.
	useEffect(() => {
		if (!isScanning) {
			return;
		}

		let stream: MediaStream | undefined;
		let timer: number | undefined;
		let isStopped = false;

		Promise.all([
			makeQrReader(),
			navigator.mediaDevices.getUserMedia({
				video: { facingMode: 'environment' },
				audio: false,
			}),
		])
			.then(([readQrCode, cameraStream]) => {
				stream = cameraStream;

				if (isStopped || !videoRef.current) {
					cameraStream.getTracks().forEach((track) => track.stop());
					return;
				}

				videoRef.current.srcObject = cameraStream;
				void videoRef.current.play();
				timer = window.setInterval(async () => {
					const video = videoRef.current;

					// Skip while a frame is still being read, or while the video has no frame yet (readyState 2 is
					// HAVE_CURRENT_DATA).
					if (!video || isBusy.current || video.readyState < 2) {
						return;
					}

					isBusy.current = true;

					try {
						const code = await readQrCode(video);

						if (code) {
							await handleCode(code.trim());
						}
					} finally {
						isBusy.current = false;
					}
				}, SCAN_INTERVAL);
			})
			.catch(() => setCamera({ status: 'no-camera' }));

		return () => {
			isStopped = true;
			window.clearInterval(timer);
			stream?.getTracks().forEach((track) => track.stop());
		};
	}, [isScanning, handleCode]);

	// Back to where the scanner was opened from. Opened straight from a link, there is no page to go back to, so it
	// goes to the roster.
	const handleClose = () => {
		if (window.history.length > 1) {
			router.back();
			return;
		}

		router.push(buildRosterUrl(eventId));
	};

	const result = camera.status === 'result' ? camera.result : undefined;

	return (
		<div
			className="badge-scan-screen"
			data-colorset="dark"
		>
			<div className="badge-scan-top">
				<Button
					variant="outline-on-photo"
					size="small"
					icon="close"
					ariaLabel="Sluiten"
					onClick={handleClose}
				/>
				<Title
					value="Kaart scannen"
					size={4}
					element="p"
				/>
				<span className="badge-scan-top-space" />
			</div>
			{isConDay && (
				<>
					<Tag
						value={`${scanCount.data} gescand vandaag`}
						tone="glass"
						isPill
					/>

					{camera.status !== 'no-camera' && (
						<div className="badge-scan-frame">
							<video
								ref={videoRef}
								muted
								playsInline
								className="badge-scan-video"
							/>
						</div>
					)}

					{camera.status === 'scanning' && <p className="body badge-scan-hint">Houd de QR-code van de kaart in het kader</p>}

					{camera.status === 'no-camera' && (
						<p className="body badge-scan-hint">Geen toegang tot de camera. Sta de camera toe in je browser en open deze pagina opnieuw.</p>
					)}
				</>
			)}

			{hasCountFailed && (
				<InlineError
					text="Het scannen is niet geladen."
					onRetry={() => scanCount.refetch()}
				/>
			)}
			{isNotConDay && (
				<p className="body badge-scan-hint">Scannen kan alleen op een con-dag, voor de staff van de con.</p>
			)}

			{result && (
				<section
					className="badge-scan-sheet"
					data-colorset="white"
					aria-live="polite"
				>
					<Title
						value={result.is_counted ? '+1 bezoek' : 'Vandaag al gescand'}
						size={3}
						element="h2"
					/>
					<MemberCard
						rank={result.rank.replace('_', '-') as MemberCardRank}
						rankLabel={RANK_LABELS[result.rank]}
						name={result.name}
						handle={result.handle ? `@${result.handle}` : ''}
						favoriteAnime={result.favourite_anime ?? ''}
						visits={result.visits}
						photoUrl={result.photo_url ?? undefined}
						size="m"
					/>
					<p className="body is-small">
						{result.is_counted
							? `Nu ${result.visits} keer bij de stand. Het staat meteen op de kaart.`
							: 'Deze kaart telt vandaag al mee: één bezoek per dag.'}
					</p>
					{result.is_banned && (
						<Alert
							variant="error"
							title={`${result.name} is gebannen`}
							value={`${result.banned_since ? `Gebannen sinds ${BANNED_FORMAT.format(new Date(result.banned_since))}. ` : ''}Het bezoek telt gewoon mee; je hoeft niets te doen.`}
						/>
					)}
					<Button
						value="Volgende scannen"
						icon="search"
						isWide
						onClick={() => setCamera({ status: 'scanning' })}
					/>
				</section>
			)}
		</div>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const BadgeScanPageWithSearchParams = () => (
	<div className="badge-scan">
		<Suspense>
			<BadgeScanPage />
		</Suspense>
	</div>
);

export default BadgeScanPageWithSearchParams;
