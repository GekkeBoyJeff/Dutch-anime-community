'use client';

// BadgeScanPage is "Kaart scannen", at /dashboard/evenementen/scannen/?id=…, for the con's staff on a con day: the
// phone's camera over the whole screen and how many cards were scanned today. A member's card is +1 visit, once per con
// day, and a sheet shows their whole card; a banned member's visit counts as well, and the sheet says they are banned.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { scanCountQuery, useScanCard } from '@/data/events/scan';
import type { ScanResult } from '@/data/events/scan';
import { useDashboard } from '@/hooks/useDashboard';
import { useQrCamera } from '@/hooks/useQrCamera';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import InlineError from '@/materials/components/InlineError/InlineError';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardRank } from '@/materials/components/MemberCard/MemberCard';

// What the camera is doing on a con day: reading cards, refused by the browser, or paused under a scan's result.
type CameraState =
	| { status: 'scanning' }
	| { status: 'no-camera' }
	| { status: 'result'; result: ScanResult };

// The code behind a card's QR: the member's card_token, a UUID.
const CARD_CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ScanResultSheetProps = {
	// What the scan counted: the member's card, whether the visit counts, and whether they are banned.
	result: ScanResult;
	// Called by "Volgende scannen": the camera reads on.
	onNext: () => void;
};

// The sheet under the camera after a scan: "+1 bezoek" or "Vandaag al gescand", the member's whole card, how often they
// came, and for a banned member that they are banned (the visit counts anyway).
const ScanResultSheet = ({
	result,
	onNext,
}: ScanResultSheetProps) => (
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
				value={`${result.banned_since ? `Gebannen sinds ${formatDate(result.banned_since, 'day')}. ` : ''}Het bezoek telt gewoon mee; je hoeft niets te doen.`}
			/>
		)}
		<Button
			value="Volgende scannen"
			icon="search"
			isWide
			onClick={onNext}
		/>
	</section>
);

// The database decides what a scan counts (scan_member_card); the page only reads the QR code, with useQrCamera.
const BadgeScanPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { own } = useDashboard();
	const scanCount = useQuery(scanCountQuery(eventId, own.id));
	const { mutateAsync: scanCard } = useScanCard(eventId, own.id);
	const [camera, setCamera] = useState<CameraState>({ status: 'scanning' });
	// Today is a day of the con and the viewer is on its staff: the count has loaded as a number. Everything of a con day
	// (the count, the camera and its line) shows from then on, all at once, so nothing moves when the count arrives.
	const isConDay = typeof scanCount.data === 'number';
	const isNotConDay = scanCount.data === null;
	// The count did not load: a failure, said as one, never as a day without scanning.
	const hasCountFailed = scanCount.data === undefined && scanCount.isError;
	const isScanning = isConDay && camera.status === 'scanning';

	const handleCode = async (code: string) => {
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
	};

	const videoRef = useQrCamera(isScanning, handleCode, () => setCamera({ status: 'no-camera' }));

	// Back to where the scanner was opened from. Opened straight from a link, there is no page to go back to, so it
	// goes to the roster.
	const handleClose = () => {
		if (window.history.length > 1) {
			router.back();
			return;
		}

		router.push(buildEventPageUrl(eventId, 'rooster'));
	};

	const result = camera.status === 'result' ? camera.result : undefined;

	return (
		<div
			className="badge-scan"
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
				<ScanResultSheet
					result={result}
					onNext={() => setCamera({ status: 'scanning' })}
				/>
			)}
		</div>
	);
};

export default BadgeScanPage;
