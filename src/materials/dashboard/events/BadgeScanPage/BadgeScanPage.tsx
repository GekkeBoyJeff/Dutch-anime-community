'use client';

// BadgeScanPage is "Kaart scannen", at /dashboard/evenementen/scannen/: the camera over the whole screen, for whoever
// may use Apps and for the con's own staff, on a day of a con. Opened from Apps it counts for the con of today, from a
// con's page (?id=) for that con. Every card it reads counts a visit, once per con: a bar at the top says what the scan
// did while the camera reads on, and tapping a counted bar shows the visitor's whole card. "Vandaag" lists the day's
// visitors: beside the camera on a laptop, under it on a tablet, as a second tab on a phone. A visitor whose card will
// not scan is found by their username. Without internet a scan waits in the tab and counts as soon as it is back.

import { onlineManager, useMutationState, useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { badgeScanQuery, isUnknownCard, SCAN_MUTATION_KEY, useScanVisitor } from '@/data/events/scan';
import type { ConScan, ScanResult } from '@/data/events/scan';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useCameraPermission } from '@/hooks/useCameraPermission';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useQrCamera } from '@/hooks/useQrCamera';
import { APPS_URL } from '@/lib/apps/buildAppsUrls';
import { classNames } from '@/lib/classNames';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatDate } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import Alert from '@/materials/basics/Alert/Alert';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardRank } from '@/materials/components/MemberCard/MemberCard';
import CameraScreen from '@/materials/dashboard/CameraScreen/CameraScreen';
import EventPeopleList from '@/materials/dashboard/events/EventPeopleList/EventPeopleList';
import ScanVisitorDialog from '@/materials/dashboard/events/ScanVisitorDialog/ScanVisitorDialog';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Viewfinder from '@/materials/dashboard/Viewfinder/Viewfinder';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The phone's two tabs: the camera, or the day's visitors.
type ScanTab = 'scan' | 'today';

// The code behind a card's QR: the member's card_token, a UUID.
const CARD_CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The bar's words for a notice without a visitor: its icon, its title and its line.
const NOTICE_TEXTS = {
	'waiting': {
		icon: 'clock',
		title: '+1 bezoek',
		text: 'Telt mee zodra er weer internet is.',
	},
	'no-event': {
		icon: 'info',
		title: 'DAC-kaart · telt niet mee',
		text: 'Vandaag is er geen evenement.',
	},
	'not-a-card': {
		icon: 'error',
		title: 'Dit is geen DAC-kaart',
		text: 'Vraag naar de QR-code in de app of op papier.',
	},
	'unknown-card': {
		icon: 'error',
		title: 'Deze kaart kennen we niet',
		text: 'Misschien is hij vernieuwd. Zoek de bezoeker op hun gebruikersnaam.',
	},
	'failed': {
		icon: 'error',
		title: 'Scannen lukte niet',
		text: 'Houd de kaart nog een keer in het kader.',
	},
} satisfies Record<string, { icon: IconName; title: string; text: string }>;

// What the last scan did, as the bar at the top says it: the scan's answer, or what went wrong without one.
type ScanNotice = { result: ScanResult } | { kind: keyof typeof NOTICE_TEXTS };

type ScanBarProps = {
	// What the last scan did.
	notice: ScanNotice;
	// Opens the visitor's whole card, for a scan with a visitor.
	onOpen: (result: ScanResult) => void;
};

// The bar at the top after a scan: the visitor with "+1 bezoek" or when they were counted at this con, or what went
// wrong. A bar with a visitor opens their whole card.
const ScanBar = ({
	notice,
	onOpen,
}: ScanBarProps) => {
	if ('result' in notice) {
		const { result } = notice;
		const title = result.is_counted ? `+1 bezoek · ${result.name}` : `Al gescand op deze con · ${result.name}`;
		const text = result.is_counted
			? `${result.visits}e keer bij de DAC-stand`
			: `${formatDate(result.scanned_at, 'weekday')} om ${formatDate(result.scanned_at, 'time')}. Een kaart telt één keer per con.`;

		return (
			<Interactive
				ariaLabel={`${title}. Bekijk de hele kaart`}
				onClick={() => onOpen(result)}
				className={classNames('badge-scan-bar', !result.is_counted && 'is-warning')}
			>
				<Avatar src={result.photo_url ?? undefined} />
				<span className="badge-scan-bar-text">
					<span className="body is-small is-strong">{title}</span>
					<span className="body is-small">{text}</span>
				</span>
			</Interactive>
		);
	}

	const { icon, title, text } = NOTICE_TEXTS[notice.kind];

	return (
		<div className={classNames('badge-scan-bar', notice.kind !== 'waiting' && 'is-warning')}>
			<Icon name={icon} />
			<span className="badge-scan-bar-text">
				<span className="body is-small is-strong">{title}</span>
				<span className="body is-small">{text}</span>
			</span>
		</div>
	);
};

type ScanResultSheetProps = {
	// What the scan counted: the visitor's card, whether the visit counts, and whether they are banned.
	result: ScanResult;
	// Called by "Verder scannen": the sheet closes.
	onNext: () => void;
};

// The visitor's whole card under the camera, from the bar: "+1 bezoek" or when they were counted at this con, how often
// they came, and for a banned member that they are banned (the visit counts anyway).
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
			value={result.is_counted ? '+1 bezoek' : 'Al gescand op deze con'}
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
				: `Geteld op ${formatDate(result.scanned_at, 'weekday')} om ${formatDate(result.scanned_at, 'time')}. Een kaart telt één keer per con.`}
		</p>
		{result.is_banned && (
			<Alert
				variant="error"
				title={`${result.name} is gebannen`}
				value={`${result.banned_since ? `Gebannen sinds ${formatDate(result.banned_since, 'day')}. ` : ''}Het bezoek telt gewoon mee; je hoeft niets te doen.`}
			/>
		)}
		<Button
			value="Verder scannen"
			icon="search"
			isWide
			onClick={onNext}
		/>
	</section>
);

type CameraHelpProps = {
	// Whether the browser refused the camera; otherwise it has not asked yet.
	isBlocked: boolean;
	// Turns the camera on: the browser asks, or asks again.
	onStart: () => void;
	// Opens "Zoek een bezoeker", for counting without the camera.
	onSearch: () => void;
};

// Instead of the picture: what the camera is for, before the browser asks for the first time; or, when it was refused,
// how to allow it, and counting a visitor by their username meanwhile.
const CameraHelp = ({
	isBlocked,
	onStart,
	onSearch,
}: CameraHelpProps) => {
	if (!isBlocked) {
		return (
			<EmptyState
				icon="camera"
				title="De scanner gebruikt je camera"
				text="Daarmee lees je de QR-code op de DAC-kaart van een bezoeker. Je browser vraagt daarna om toestemming."
				action={{
					value: 'Camera aanzetten',
					icon: 'camera',
					onClick: onStart,
				}}
			/>
		);
	}

	return (
		<div className="badge-scan-help">
			<EmptyState
				icon="camera"
				title="De camera staat uit voor deze site"
				text="Zet hem aan in je browser:"
				action={{
					value: 'Opnieuw proberen',
					icon: 'rotate',
					onClick: onStart,
				}}
			/>
			<ol className="body is-small badge-scan-help-steps">
				<li>Tik op het slotje naast het webadres.</li>
				<li>Zet Camera op Toestaan.</li>
				<li>Kom terug en tik op Opnieuw proberen.</li>
			</ol>
			<Button
				value="Zoek op gebruikersnaam"
				icon="search"
				variant="outline-on-photo"
				onClick={onSearch}
			/>
		</div>
	);
};

type TodayListProps = {
	// The con's scans of today, newest first.
	scans: ConScan[];
	// How many visitors the con counted on all its days.
	conCount: number;
	// What is typed in the search.
	query: string;
	// Called with what is typed in the search.
	onQueryChange: (query: string) => void;
};

// "Vandaag": the day's visitors, newest first, with how many came today and at the whole con, and a search.
const TodayList = ({
	scans,
	conCount,
	query,
	onQueryChange,
}: TodayListProps) => {
	const foundScans = scans.filter((scan) => matchesSearch([scan.name, scan.handle], query));

	return (
		<>
			<div className="badge-scan-today-head">
				<Title
					value="Vandaag"
					size={4}
					element="h2"
				/>
				<span className="body is-small badge-scan-today-count">{`${scans.length} vandaag · ${conCount} deze con`}</span>
			</div>
			<TextInput
				size="small"
				value={query}
				placeholder="Zoek in vandaag"
				aria-label="Zoek een bezoeker van vandaag"
				onChange={(change) => onQueryChange(change.target.value)}
			/>
			{foundScans.length > 0 ? (
				<EventPeopleList
					items={foundScans.map((scan) => ({
						key: String(scan.member_id),
						avatarUrl: scan.photo_url ?? undefined,
						name: scan.name,
						sub: scan.handle ? `@${scan.handle} · ${formatDate(scan.scanned_at, 'time')}` : formatDate(scan.scanned_at, 'time'),
						tag: {
							value: '+1',
							tone: 'good',
							isPill: true,
						},
					}))}
				/>
			) : <p className="body is-small badge-scan-today-empty">{query.trim() ? 'Niemand gevonden.' : 'Nog niemand gescand vandaag.'}</p>}
		</>
	);
};

// The database decides who may scan and what a scan counts (can_scan, count_visit); the page reads the QR code with
// useQrCamera and says what came back.
const BadgeScanPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventIdInUrl = Number(searchParams.get('id')) || undefined;
	const scanner = useQuery(badgeScanQuery(eventIdInUrl));
	const event = scanner.data?.event;
	const canScan = scanner.data?.canScan === true;
	const scanVisitor = useScanVisitor();
	const waitingCount = useMutationState({
		filters: {
			mutationKey: SCAN_MUTATION_KEY,
			predicate: (mutation) => mutation.state.isPaused,
		},
	}).length;
	const permission = useCameraPermission();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [isStartAsked, setIsStartAsked] = useState(false);
	const [isRefused, setIsRefused] = useState(false);
	const [notice, setNotice] = useState<ScanNotice>();
	const [openResult, setOpenResult] = useState<ScanResult>();
	const [tab, setTab] = useState<ScanTab>('scan');
	const [query, setQuery] = useState('');
	const [isSearchOpen, setIsSearchOpen] = useState(false);

	// Without a con there is nothing to count, but the camera still reads a card, to say so (no event today).
	const isOpenForScanning = scanner.isSuccess && (canScan || !event);
	// "Opnieuw proberen" asks the browser again, also while it still reports the camera as refused.
	const isBlocked = isRefused || (permission === 'denied' && !isStartAsked);
	const isCameraOn = isOpenForScanning && !isBlocked && (permission === 'granted' || isStartAsked);
	// The camera stops while the whole card or the search is open, and on a phone while "Vandaag" is shown.
	const isScanning = isCameraOn && !openResult && !isSearchOpen && !(isPhone && tab === 'today');
	const todayScans = (scanner.data?.scans ?? []).filter((scan) => scan.day_id === event?.dayId);

	// Counts a visitor at today's con. Without internet the save waits for it (TanStack Query pauses it) and the bar says
	// so at once; what it answers later, useScanVisitor says. Online the bar shows the newest scan's answer.
	const count = (visitor: { card: string } | { memberId: number }) => {
		if (!event) {
			return;
		}

		if (!onlineManager.isOnline()) {
			setNotice({ kind: 'waiting' });
			scanVisitor.mutate({
				eventId: event.id,
				...visitor,
			});
			return;
		}

		scanVisitor.mutate({
			eventId: event.id,
			...visitor,
		}, {
			onSuccess: (result) => setNotice({ result }),
			onError: (error) => setNotice({ kind: isUnknownCard(error) ? 'unknown-card' : 'failed' }),
		});
	};

	const handleCode = (code: string) => {
		if (!CARD_CODE.test(code)) {
			setNotice({ kind: 'not-a-card' });
			return;
		}

		if (!event) {
			setNotice({ kind: 'no-event' });
			return;
		}

		count({ card: code });
	};

	const videoRef = useQrCamera(isScanning, handleCode, () => setIsRefused(true));

	const handleStart = () => {
		setIsRefused(false);
		setIsStartAsked(true);
	};

	const handleCountFound = (memberId: number) => {
		setIsSearchOpen(false);
		count({ memberId });
	};

	// Back to where the scanner was opened from. Opened straight from a link, there is no page to go back to: the con's
	// roster for a con's scanner, Apps otherwise.
	const handleClose = () => {
		if (window.history.length > 1) {
			router.back();
			return;
		}

		router.push(eventIdInUrl ? buildEventPageUrl(eventIdInUrl, 'rooster') : APPS_URL);
	};

	let pillText = 'Geen evenement vandaag';

	if (waitingCount > 0) {
		pillText = `Geen internet · ${waitingCount} wachten`;
	} else if (event) {
		pillText = `${event.name} · ${todayScans.length} vandaag`;
	}

	return (
		<CameraScreen
			title="Kaart scannen"
			onClose={handleClose}
			action={event && canScan
				? {
					icon: 'search',
					ariaLabel: 'Zoek op gebruikersnaam',
					onClick: () => setIsSearchOpen(true),
				}
				: undefined}
			className="badge-scan"
		>
			{scanner.isError && (
				<InlineError
					text="Het scannen is niet geladen."
					onRetry={() => scanner.refetch()}
				/>
			)}

			{scanner.isSuccess && event && !canScan && (
				<EmptyState
					icon="lock"
					title="Scannen kan hier niet"
					text="Kaart scannen is voor wie Apps mag gebruiken en voor de staff van de con."
				/>
			)}

			{isOpenForScanning && (
				<>
					<Tag
						value={pillText}
						tone={waitingCount > 0 ? 'yellow' : 'glass'}
						isPill
					/>
					<div className="badge-scan-body">
						<div className={classNames('badge-scan-camera', tab === 'today' && 'is-hidden')}>
							<div role="status">
								{notice && (
									<ScanBar
										notice={notice}
										onOpen={setOpenResult}
									/>
								)}
							</div>
							{isCameraOn ? (
								<Viewfinder
									videoRef={videoRef}
									hint="Houd de QR-code van de kaart in het kader"
								/>
							) : (
								<CameraHelp
									isBlocked={isBlocked}
									onStart={handleStart}
									onSearch={() => setIsSearchOpen(true)}
								/>
							)}
						</div>
						{event && (
							<section
								className={classNames('badge-scan-today', tab === 'scan' && 'is-hidden')}
								data-colorset="white"
							>
								<TodayList
									scans={todayScans}
									conCount={scanner.data?.scans.length ?? 0}
									query={query}
									onQueryChange={setQuery}
								/>
							</section>
						)}
					</div>
					{event && (
						<div className="badge-scan-tabs">
							<SegmentedControl
								items={[
									{
										value: 'scan',
										label: 'Scannen',
									},
									{
										value: 'today',
										label: 'Vandaag',
										count: todayScans.length,
									},
								]}
								value={tab}
								ariaLabel="Scannen of vandaag"
								onValueChange={setTab}
							/>
						</div>
					)}
				</>
			)}

			{openResult && (
				<ScanResultSheet
					result={openResult}
					onNext={() => setOpenResult(undefined)}
				/>
			)}

			{event && (
				<ScanVisitorDialog
					open={isSearchOpen}
					eventId={event.id}
					scans={scanner.data?.scans ?? []}
					onConfirm={handleCountFound}
					onClose={() => setIsSearchOpen(false)}
				/>
			)}
		</CameraScreen>
	);
};

export default BadgeScanPage;
