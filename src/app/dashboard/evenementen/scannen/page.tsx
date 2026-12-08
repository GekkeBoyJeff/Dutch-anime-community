'use client';

// 'use client' makes this page also run in the browser: it uses the phone's camera there.

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { RANK_LABELS } from '@/lib/dashboardModules';
import { loadConvention, buildRosterUrl } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardRank } from '@/materials/components/MemberCard/MemberCard';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

import './badge-scan.scss';

// "Kaart scannen", at /dashboard/evenementen/scannen/?id=…, for the con's staff on a con day: the phone's camera over
// the whole screen and how many cards were scanned today. A member's card is +1 visit, once per con day, and a sheet
// shows their whole card; a banned member's visit counts as well, and the sheet says they are banned.

type ScanResult = Database['public']['Functions']['scan_member_card']['Returns'][number];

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

// What the screen is doing.
type ScannerState =
	| { status: 'loading' }
	| { status: 'not-today' }
	| { status: 'no-camera' }
	| { status: 'scanning' }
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
	const [state, setState] = useState<ScannerState>({ status: 'loading' });
	const [scannedToday, setScannedToday] = useState(0);
	// A ref, not state: the timer reads it between frames without a new render, so a slow read never starts twice.
	const isBusy = useRef(false);

	// Whether the con has a day today and the viewer is on its staff; and today's count so far.
	useEffect(() => {
		loadConvention(eventId)
			.then(async (convention) => {
				const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
				const day = convention?.days.find((item) => item.day === today);

				if (!convention || !day || convention.ownStaffId === undefined) {
					setState({ status: 'not-today' });
					return;
				}

				const { count } = await getSupabase()
					.from('scans')
					.select('id', {
						count: 'exact',
						head: true,
					})
					.eq('day_id', day.id);

				setScannedToday(count ?? 0);
				setState({ status: 'scanning' });
			})
			.catch(() => setState({ status: 'not-today' }));
	}, [eventId]);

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

		const { data, error } = await getSupabase().rpc('scan_member_card', {
			target_event: eventId,
			card: code,
		});
		const result = data?.[0];

		if (error || !result) {
			// scan_member_card raises P0002 (no_data_found) for a card it does not know, such as one that was renewed.
			notify({
				title: error?.code === 'P0002' ? 'Deze kaart kennen we niet. Misschien is hij vernieuwd.' : 'Scannen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		setScannedToday(result.scanned_today);
		setState({
			status: 'result',
			result,
		});
	}, [eventId]);

	// The camera, while scanning: the back camera of the phone into the video, and every SCAN_INTERVAL one frame to the
	// QR reader. The camera stops when the sheet opens or the page closes.
	useEffect(() => {
		if (state.status !== 'scanning') {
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
			.catch(() => setState({ status: 'no-camera' }));

		return () => {
			isStopped = true;
			window.clearInterval(timer);
			stream?.getTracks().forEach((track) => track.stop());
		};
	}, [state.status, handleCode]);

	// Back to where the scanner was opened from. Opened straight from a link, there is no page to go back to, so it
	// goes to the roster.
	const handleClose = () => {
		if (window.history.length > 1) {
			router.back();
			return;
		}

		router.push(buildRosterUrl(eventId));
	};

	const result = state.status === 'result' ? state.result : undefined;

	return (
		<div
			className="badge-scan-screen"
			data-colorset="dark"
			role="dialog"
			aria-modal="true"
			aria-label="Kaart scannen"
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
			<Tag
				value={`${scannedToday} gescand vandaag`}
				tone="glass"
				isPill
			/>

			{(state.status === 'scanning' || state.status === 'result') && (
				<div className="badge-scan-frame">
					<video
						ref={videoRef}
						muted
						playsInline
						className="badge-scan-video"
					/>
				</div>
			)}

			{state.status === 'scanning' && <p className="body badge-scan-hint">Houd de QR-code van de kaart in het kader</p>}

			{state.status === 'not-today' && (
				<p className="body badge-scan-hint">Scannen kan alleen op een con-dag, voor de staff van de con.</p>
			)}
			{state.status === 'no-camera' && (
				<p className="body badge-scan-hint">Geen toegang tot de camera. Sta de camera toe in je browser en open deze pagina opnieuw.</p>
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
						onClick={() => setState({ status: 'scanning' })}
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
