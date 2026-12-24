'use client';

import { onlineManager, useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { BELOW_DESKTOP_QUERY, PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useCameraPermission } from '@/hooks/useCameraPermission';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useQrCamera } from '@/hooks/useQrCamera';
import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import { RANK_LABELS } from '@/lib/ranksAndRoles';
import { APPS_URL } from '@/lib/urls/buildAppsUrls';
import { buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import Alert from '@/materials/basics/Alert/Alert';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import CameraScreen from '@/materials/dashboard/CameraScreen/CameraScreen';
import Viewfinder from '@/materials/dashboard/Viewfinder/Viewfinder';
import type { ViewfinderTone } from '@/materials/dashboard/Viewfinder/Viewfinder';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';
import ScanVisitorDialog from '@/modules/events/components/ScanVisitorDialog/ScanVisitorDialog';
import type { BadgeScanEvent, EventScan, ScanResult, ScanVisitor } from '@/modules/events/data/scan';
import { badgeScanQuery, isUnknownCard, useDropWaitingScan, useScanVisitor, useUndoVisit, useWaitingScans } from '@/modules/events/data/scan';
import type { MemberCardRank } from '@/modules/members/components/MemberCard/MemberCard';
import MemberCard from '@/modules/members/components/MemberCard/MemberCard';

// The phone's two tabs: the camera, or the day's visitors.
type ScanTab = 'scan' | 'today';

// How many faces "Net gescand" shows.
const RECENT_FACES = 3;

// How long the bar says what a scan did, in milliseconds: time to read its two lines, and gone before the next visitor.
const NOTICE_SHOWN_MS = 5000;

// The code behind a card's QR: the member's card_token, a UUID.
const CARD_CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// What the bar after a scan says, and what the frame's corners show: a visitor's scan with the event it counted at, a
// scan that waits for the internet, a visit taken back (with the visitor's name, unknown for a card scanned offline), or
// what went wrong without a visitor.
type ScanNotice =
	| { kind: 'result'; result: ScanResult; event: BadgeScanEvent }
	| { kind: 'waiting'; visitor: ScanVisitor }
	| { kind: 'undone'; name?: string }
	| { kind: keyof typeof PROBLEM_TEXTS };

// The colour of the bar, which also rings the visitor's face: green when a visit counts, red when it went wrong or the
// visitor is banned, yellow when it did not count again or waits for the internet, purple when there is no event to
// count at, grey for a visit taken back.
type ScanBarTone = 'good' | 'red' | 'yellow' | 'purple' | 'grey';

// What the bar shows for one notice: the visitor's face or an icon, its two lines, and its colour and that of the
// frame's corners.
type ScanBarContent = {
	photoUrl?: string;
	icon?: IconName;
	title: string;
	text: string;
	tone: ScanBarTone;
	frameTone: ViewfinderTone;
};

// The bar's words when nothing was counted and there is no visitor to show.
const PROBLEM_TEXTS = {
	'no-event': {
		icon: 'info',
		title: 'DAC-kaart · telt niet mee',
		text: 'Vandaag is er geen evenement. Bezoeken tellen alleen op een evenement.',
		tone: 'purple',
		frameTone: 'yellow',
	},
	'not-a-card': {
		icon: 'error',
		title: 'Dit is geen DAC-kaart',
		text: 'Vraag naar de QR-code in de app of op papier.',
		tone: 'red',
		frameTone: 'red',
	},
	'unknown-card': {
		icon: 'error',
		title: 'Deze kaart kennen we niet',
		text: 'Misschien is hij vernieuwd. Zoek de bezoeker op hun gebruikersnaam.',
		tone: 'red',
		frameTone: 'red',
	},
	'failed': {
		icon: 'error',
		title: 'Scannen lukte niet',
		text: 'Houd de kaart nog een keer in het kader.',
		tone: 'red',
		frameTone: 'red',
	},
} satisfies Record<string, { icon: IconName; title: string; text: string; tone: ScanBarTone; frameTone: ViewfinderTone }>;

// The scanner's words that differ by the kind of event: the event in a sentence, what a visitor's visits are (a meetup
// has no stand), and who may scan there.
const KIND_TEXTS: Record<BadgeScanEvent['kind'], { thisEvent: string; visits: string; whoScans: string }> = {
	con: {
		thisEvent: 'deze con',
		visits: 'keer bij de DAC-stand',
		whoScans: 'Kaart scannen is voor wie Apps mag gebruiken en voor de staff van de con.',
	},
	meetup: {
		thisEvent: 'deze meetup',
		visits: 'keer bij DAC',
		whoScans: 'Kaart scannen is voor wie Apps mag gebruiken en voor het event-team.',
	},
};

// The line under a counted visitor's name: how often they came, or for a banned member that they are banned and that
// the visit counts anyway.
const getCountedText = (result: ScanResult, event: BadgeScanEvent): string => {
	if (!result.is_banned) {
		return `${result.visits}e ${KIND_TEXTS[event.kind].visits}`;
	}

	const since = result.banned_since ? `Gebannen sinds ${formatDate(result.banned_since, 'day')}.` : 'Gebannen.';

	return `${since} Het bezoek telt mee; je hoeft niets te doen.`;
};

// What the bar shows for a scan with a visitor: "+1 bezoek" with how often they came, or when they were counted at this
// event before.
const getResultBar = (result: ScanResult, event: BadgeScanEvent): ScanBarContent => {
	const photoUrl = result.photo_url ?? undefined;

	if (!result.is_counted) {
		return {
			photoUrl,
			title: `Al gescand op ${KIND_TEXTS[event.kind].thisEvent} · ${result.name}`,
			text: `${formatDate(result.scanned_at, 'weekday')} om ${formatDate(result.scanned_at, 'time')}. Een kaart telt één keer per evenement.`,
			tone: 'yellow',
			frameTone: 'yellow',
		};
	}

	return {
		photoUrl,
		title: `+1 bezoek · ${result.name}`,
		text: getCountedText(result, event),
		tone: result.is_banned ? 'red' : 'good',
		frameTone: 'good',
	};
};

// What the bar shows for any notice.
const getScanBar = (notice: ScanNotice): ScanBarContent => {
	if (notice.kind === 'result') {
		return getResultBar(notice.result, notice.event);
	}

	if (notice.kind === 'waiting') {
		return {
			icon: 'clock',
			title: '+1 bezoek',
			text: 'Telt mee zodra er weer internet is.',
			tone: 'yellow',
			frameTone: 'good',
		};
	}

	if (notice.kind === 'undone') {
		return {
			icon: 'undo',
			title: notice.name ? `Bezoek van ${notice.name} teruggedraaid` : 'Bezoek teruggedraaid',
			text: 'Het bezoek telt niet mee. Scan de kaart opnieuw om te tellen.',
			tone: 'grey',
			frameTone: 'yellow',
		};
	}

	return PROBLEM_TEXTS[notice.kind];
};

// The line under the frame: the next card once a visitor's card was read, else how to hold a card. A laptop's camera
// is not where the frame is drawn, so there the next card is held "voor de camera".
const getHint = (notice: ScanNotice | undefined, isFilledByCamera: boolean): string => {
	const isCardRead = notice?.kind === 'result' || notice?.kind === 'waiting';

	if (!isCardRead) {
		return 'Houd de QR-code van de kaart in het kader';
	}

	return isFilledByCamera ? 'Houd de volgende kaart in het kader' : 'Houd de volgende kaart voor de camera';
};

type ScanBarProps = {
	// What the last scan did.
	notice: ScanNotice;
	// Whether the bar still says it; once its time is up it fades out.
	isShown: boolean;
	// Opens the visitor's whole card, for a scan with a visitor.
	onOpen: (result: ScanResult) => void;
	// Takes back the visit the bar is about ("Ongedaan"). Defaults to none: there is nothing to take back.
	onUndo?: () => void;
	// Whether the visit is being taken back.
	isUndoPending: boolean;
};

// The bar over the top of the frame after a scan: the visitor with "+1 bezoek" or when they were counted at this event,
// a scan waiting for the internet, a visit taken back, or what went wrong. A visit that counted is taken back with
// "Ongedaan"; tapping the rest of a bar with a visitor opens their whole card.
const ScanBar = ({
	notice,
	isShown,
	onOpen,
	onUndo,
	isUndoPending,
}: ScanBarProps) => {
	const bar = getScanBar(notice);

	return (
		<div
			className={classNames('badge-scan-bar', `is-${bar.tone}`, !isShown && 'is-invisible')}
			data-colorset="white"
		>
			{bar.icon ? (
				<span className="badge-scan-bar-icon">
					<Icon name={bar.icon} />
				</span>
			) : <Avatar src={bar.photoUrl} />}
			<span className="badge-scan-bar-text">
				<span className="body is-small is-strong">
					{notice.kind === 'result' ? (
						<Interactive
							ariaLabel={`${bar.title}. Bekijk de hele kaart`}
							onClick={() => onOpen(notice.result)}
							value={bar.title}
						/>
					) : bar.title}
				</span>
				<span className="body is-small badge-scan-bar-line">{bar.text}</span>
			</span>
			{onUndo && (
				<Button
					value="Ongedaan"
					variant="secondary"
					size="compact"
					isPending={isUndoPending}
					onClick={onUndo}
				/>
			)}
		</div>
	);
};

type ScanResultSheetProps = {
	// What the scan counted: the visitor's card, whether the visit counts, and whether they are banned.
	result: ScanResult;
	// The event the visit counts for: its kind in the title, its name in the line under "Geteld om 11:42".
	event: BadgeScanEvent;
	// Called by "Verder scannen": the sheet closes.
	onNext: () => void;
	// Called by "Ongedaan maken", for a visit that counted now: the visit is taken back.
	onUndo: () => void;
	// Whether the visit is being taken back.
	isUndoPending: boolean;
};

// The visitor's whole card under the camera, from the bar: "+1 bezoek" or when they were counted at this event, when
// it counted, and for a banned member that they are banned (the visit counts anyway). A visit that counted now can be
// taken back from here.
const ScanResultSheet = ({
	result,
	event,
	onNext,
	onUndo,
	isUndoPending,
}: ScanResultSheetProps) => (
	<section
		className="badge-scan-sheet"
		data-colorset="white"
		aria-live="polite"
	>
		<Title
			value={result.is_counted ? '+1 bezoek' : `Al gescand op ${KIND_TEXTS[event.kind].thisEvent}`}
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
		<div className={classNames('badge-scan-sheet-counted', !result.is_counted && 'is-earlier')}>
			<Icon name={result.is_counted ? 'success' : 'clock'} />
			<span className="badge-scan-sheet-counted-text">
				<span className="body is-small is-strong">
					{result.is_counted
						? `Geteld om ${formatDate(result.scanned_at, 'time')}`
						: `Geteld op ${formatDate(result.scanned_at, 'weekday')} om ${formatDate(result.scanned_at, 'time')}`}
				</span>
				<span className="body is-small">{`Voor ${event.name}. Een kaart telt één keer per evenement.`}</span>
			</span>
		</div>
		{result.is_banned && (
			<Alert
				tone="error"
				title={`${result.name} is gebannen`}
				text={`${result.banned_since ? `Gebannen sinds ${formatDate(result.banned_since, 'day')}. ` : ''}Het bezoek telt gewoon mee; je hoeft niets te doen.`}
			/>
		)}
		<div className="badge-scan-sheet-actions">
			<Button
				value="Verder scannen"
				icon="scan-line"
				isWide
				onClick={onNext}
			/>
			{result.is_counted && (
				<Button
					value="Ongedaan maken"
					icon="undo"
					iconPosition="start"
					variant="outline"
					isWide
					isPending={isUndoPending}
					onClick={onUndo}
				/>
			)}
		</div>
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

// Under the dim frame while the camera is off: what the camera is for, before the browser asks for the first time; or,
// when it was refused, how to allow it, and counting a visitor by their username meanwhile.
const CameraHelp = ({
	isBlocked,
	onStart,
	onSearch,
}: CameraHelpProps) => {
	if (!isBlocked) {
		return (
			<div className="badge-scan-help">
				<Title
					value="De scanner gebruikt je camera"
					size={3}
					element="h2"
				/>
				<p className="body badge-scan-help-text">Daarmee lees je de QR-code op de DAC-kaart van een bezoeker.</p>
				<Button
					value="Camera aanzetten"
					icon="camera"
					iconPosition="start"
					isWide
					onClick={onStart}
				/>
				<p className="body is-small badge-scan-help-note">Je browser vraagt daarna om toestemming.</p>
			</div>
		);
	}

	return (
		<div className="badge-scan-help">
			<Title
				value="De camera staat uit voor deze site"
				size={3}
				element="h2"
			/>
			<ol className="body is-small badge-scan-help-steps">
				<li className="badge-scan-help-step">Tik op het slotje naast het webadres.</li>
				<li className="badge-scan-help-step">Zet Camera op Toestaan.</li>
				<li className="badge-scan-help-step">Laad de pagina opnieuw.</li>
			</ol>
			<Button
				value="Opnieuw proberen"
				icon="rotate"
				iconPosition="start"
				isWide
				onClick={onStart}
			/>
			<Button
				value="Zoek op gebruikersnaam"
				icon="user-search"
				iconPosition="start"
				variant="text"
				onClick={onSearch}
			/>
		</div>
	);
};

type TodayListProps = {
	// The event the scanner counts for, named beside its count.
	event: BadgeScanEvent;
	// The event's scans of today, newest first.
	scans: EventScan[];
	// How many visitors the event counted on all its days.
	eventCount: number;
	// What is typed in the search.
	query: string;
	// Called with what is typed in the search.
	onQueryChange: (query: string) => void;
	// Takes back the newest visit of today ("Ongedaan" on its row).
	onUndo: (scan: EventScan) => void;
	// Whether the newest visit is being taken back.
	isUndoPending: boolean;
};

// "Vandaag": the day's visitors, newest first, with how many came today and at the whole event, and a search. The
// newest visit can be taken back on its row.
const TodayList = ({
	event,
	scans,
	eventCount,
	query,
	onQueryChange,
	onUndo,
	isUndoPending,
}: TodayListProps) => {
	const newestScan = scans[0];
	const foundScans = scans.filter((scan) => matchesSearch([scan.name, scan.handle], query));
	const emptyText = query.trim() ? 'Niemand gevonden.' : 'Nog niemand gescand vandaag.';

	// A visitor's row: "+1", or on the newest, which stands out, "Ongedaan".
	const toRow = (scan: EventScan): KeyedListItem => {
		const row = {
			key: String(scan.member_id),
			avatar: { src: scan.photo_url ?? undefined },
			title: scan.name,
			sub: scan.handle ? `@${scan.handle} · ${formatDate(scan.scanned_at, 'time')}` : formatDate(scan.scanned_at, 'time'),
		};

		if (scan !== newestScan) {
			return {
				...row,
				tag: {
					value: '+1',
					tone: 'good',
					isPill: true,
				},
			};
		}

		return {
			...row,
			isNew: true,
			actions: [{
				value: 'Ongedaan',
				variant: 'secondary',
				isPending: isUndoPending,
				onClick: () => onUndo(scan),
			}],
		};
	};

	return (
		<>
			<div className="badge-scan-today-head">
				<Title
					value="Vandaag"
					size={4}
					element="h2"
				/>
				<span className="body is-small badge-scan-today-count">{`${scans.length} vandaag · ${eventCount} ${KIND_TEXTS[event.kind].thisEvent}`}</span>
			</div>
			<TextInput
				icon="search"
				value={query}
				placeholder="Zoek in vandaag"
				aria-label="Zoek een bezoeker van vandaag"
				onChange={(change) => onQueryChange(change.target.value)}
			/>
			{foundScans.length > 0 && (
				<ul>
					{foundScans.map(toRow).map(({ key, ...item }) => (
						<ListItem
							key={key}
							{...item}
						/>
					))}
				</ul>
			)}
			{foundScans.length === 0 && <p className="body is-small badge-scan-today-empty">{emptyText}</p>}
		</>
	);
};

/**
 * BadgeScanPage is "Kaart scannen", at /dashboard/evenementen/scannen/: the camera over the whole screen, for whoever
 * may use Apps, for a con's own staff and for the event team at a meetup, on the day of a con or a meetup. Opened from
 * Apps it counts for the con of today, else the meetup of today; from an event's page (?id=) for that event. Every card
 * it reads counts a visit, once per event: a bar over the top of the frame says for a few seconds what the scan did
 * while the camera reads on, and tapping a counted bar shows the visitor's whole card. A visit counted by mistake is
 * taken back with "Ongedaan", on the bar, on the whole card or on the newest row of "Vandaag". "Vandaag" lists the
 * day's visitors: beside the camera on a laptop, under it on a tablet, as a second tab on a phone. A visitor whose card
 * will not scan is found by their username. Without internet a scan waits in the tab and counts as soon as it is back.
 *
 * The database decides who may scan and what a scan counts (`can_scan`, `count_visit`); the page reads the QR code with
 * useQrCamera and says what came back.
 */
const BadgeScanPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const eventIdInUrl = Number(searchParams.get('id')) || undefined;
	const scanner = useQuery(badgeScanQuery(eventIdInUrl));
	const event = scanner.data?.event;
	const canScan = scanner.data?.canScan === true;
	const scanVisitor = useScanVisitor();
	const waitingScans = useWaitingScans();
	const dropWaitingScan = useDropWaitingScan();
	const undoVisit = useUndoVisit();
	const permission = useCameraPermission();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const isFilledByCamera = useMediaQuery(BELOW_DESKTOP_QUERY);
	const [isStartAsked, setIsStartAsked] = useState(false);
	const [isRefused, setIsRefused] = useState(false);
	const [notice, setNotice] = useState<ScanNotice>();
	// Counts the notices shown, so each new one is a new bar that slides in, also when it says the same as the last.
	const [noticeCount, setNoticeCount] = useState(0);
	const [isNoticeShown, setIsNoticeShown] = useState(false);
	const [openResult, setOpenResult] = useState<ScanResult>();
	const [tab, setTab] = useState<ScanTab>('scan');
	const [query, setQuery] = useState('');
	const [isSearchOpen, setIsSearchOpen] = useState(false);

	// Without an event there is nothing to count, but the camera still reads a card, to say so (no event today).
	const isOpenForScanning = scanner.isSuccess && (canScan || !event);
	// While the event of today loads, the scanner already stands as it will once loaded for an event you may scan, so
	// when the data arrives only its words and numbers change and nothing moves.
	const isScannerVisible = scanner.isPending || isOpenForScanning;
	// The parts of an event's day ("Vandaag", the phone's tabs) stand in their place while it loads, empty or invisible;
	// without an event they go.
	const hasEventParts = scanner.isPending || event !== undefined;
	// "Opnieuw proberen" asks the browser again, also while it still reports the camera as refused.
	const isBlocked = isRefused || (permission === 'denied' && !isStartAsked);
	// The browser and the member let the camera start: it was allowed before, or "Camera aanzetten" was tapped. It
	// starts only once the data says this event may be scanned.
	const isCameraAllowed = !isBlocked && (permission === 'granted' || isStartAsked);
	const isCameraOn = isOpenForScanning && isCameraAllowed;
	// Until the browser has said whether the camera is allowed (a moment after the page opens), the frame shows the
	// camera starting, as for whoever allowed it before; it turns to how to allow it only when the browser will ask.
	const isCameraExpected = isCameraAllowed || permission === undefined;
	const cameraIcon = isBlocked ? 'camera-off' : 'camera';
	const canSearch = event !== undefined && canScan && isCameraOn;
	// The search sits in the bar while the camera is on; while the scanner loads for a camera that will start, it stands
	// there already, disabled, so the bar does not change when the data arrives.
	const hasSearchAction = canSearch || (scanner.isPending && isCameraExpected);
	// The camera reads no card while the whole card or the search is open, and on a phone while "Vandaag" is shown. It
	// keeps filming meanwhile, so its picture is there at once when it reads again.
	const isReading = isCameraOn && !openResult && !isSearchOpen && !(isPhone && tab === 'today');
	const [wasReading, setWasReading] = useState(isReading);
	const todayScans = event ? (scanner.data?.scans ?? []).filter((scan) => scan.scanned_on >= event.day) : [];
	const frameTone = notice ? getScanBar(notice).frameTone : 'yellow';
	const hint = getHint(notice, isFilledByCamera);

	// The bar leaves as soon as the camera stops reading: what it said belongs to the scan before. Setting state during
	// the render, when the value changed, is React's way to follow a new value without an extra effect.
	if (isReading !== wasReading) {
		setWasReading(isReading);

		if (!isReading) {
			setIsNoticeShown(false);
		}
	}

	// The bar leaves by itself NOTICE_SHOWN_MS after a scan; a new scan changes noticeCount, so its time starts again.
	useEffect(() => {
		if (!isNoticeShown) {
			return;
		}

		const timer = window.setTimeout(() => setIsNoticeShown(false), NOTICE_SHOWN_MS);

		return () => window.clearTimeout(timer);
	}, [isNoticeShown, noticeCount]);

	const showNotice = (next: ScanNotice) => {
		setNotice(next);
		setNoticeCount((shown) => shown + 1);
		setIsNoticeShown(true);
	};

	// Counts a visitor at today's event. Without internet the save waits for it (TanStack Query pauses it) and the bar
	// says so at once; what it answers later, useScanVisitor says. Online the bar shows the newest scan's answer.
	const count = (visitor: { card: string } | { memberId: number }) => {
		if (!event) {
			return;
		}

		const scan: ScanVisitor = {
			eventId: event.id,
			...visitor,
		};

		if (!onlineManager.isOnline()) {
			showNotice({
				kind: 'waiting',
				visitor: scan,
			});
			scanVisitor.mutate(scan);
			return;
		}

		scanVisitor.mutate(scan, {
			onSuccess: (result) => showNotice({
				kind: 'result',
				result,
				event,
			}),
			onError: (error) => showNotice({ kind: isUnknownCard(error) ? 'unknown-card' : 'failed' }),
		});
	};

	const handleCode = (code: string) => {
		if (!CARD_CODE.test(code)) {
			showNotice({ kind: 'not-a-card' });
			return;
		}

		if (!event) {
			showNotice({ kind: 'no-event' });
			return;
		}

		count({ card: code });
	};

	const videoRef = useQrCamera(isCameraOn, isReading, handleCode, () => setIsRefused(true));

	const handleStart = () => {
		setIsRefused(false);
		setIsStartAsked(true);
	};

	const handleCountFound = (memberId: number) => {
		setIsSearchOpen(false);
		count({ memberId });
	};

	// Takes back a visit that counted today, from the bar, the whole card or its row in "Vandaag", and says so in the bar.
	const undo = (visit: { memberId: number; name: string }) => {
		if (!event) {
			return;
		}

		undoVisit.mutate({
			eventId: event.id,
			memberId: visit.memberId,
		}, {
			onSuccess: () => {
				setOpenResult(undefined);
				showNotice({
					kind: 'undone',
					name: visit.name,
				});
			},
		});
	};

	// "Ongedaan" on the bar: a scan that still waits for the internet is not sent; a counted visit is taken back.
	const handleUndoBar = () => {
		if (notice?.kind === 'waiting') {
			dropWaitingScan(notice.visitor);
			showNotice({ kind: 'undone' });
			return;
		}

		if (notice?.kind === 'result') {
			undo({
				memberId: notice.result.member_id,
				name: notice.result.name,
			});
		}
	};

	// Back to where the scanner was opened from. Opened straight from a link, there is no page to go back to: a meetup's
	// page for a meetup's scanner, the con's roster for a con's, Apps otherwise.
	const handleClose = () => {
		if (window.history.length > 1) {
			router.back();
			return;
		}

		if (!eventIdInUrl) {
			router.push(APPS_URL);
			return;
		}

		router.push(buildEventPageUrl(eventIdInUrl, event?.kind === 'meetup' ? 'overzicht' : 'rooster'));
	};

	// The pill says what the scans count for: on a phone and a tablet with today's count, on a computer beside "Vandaag",
	// which shows the counts itself. While the event of today loads it keeps its row in the bar.
	let pill: TagProps = { value: 'Geen evenement vandaag' };

	if (waitingScans.length > 0) {
		pill = {
			value: `Geen internet · ${waitingScans.length} wachten`,
			tone: 'yellow',
		};
	} else if (scanner.isPending) {
		pill = { value: 'Laden…' };
	} else if (event && isFilledByCamera) {
		pill = { value: `${event.name} · ${todayScans.length} vandaag` };
	} else if (event) {
		pill = {
			value: `${event.name} · telt mee`,
			tone: 'good',
		};
	}

	// The faces of the last visitors counted, under the hint once a card has counted; from a tablet up "Vandaag" stands
	// beside or under the camera, so they are not needed there.
	const recentFaces = todayScans.slice(0, RECENT_FACES).map((scan) => ({ src: scan.photo_url ?? undefined }));
	const isJustCounted = notice?.kind === 'result' && notice.result.is_counted;
	// The visitor whose visit is being taken back, so only their "Ongedaan" turns.
	const undoingMemberId = undoVisit.isPending ? undoVisit.variables.memberId : null;
	// A visit that counted now can be taken back from the bar, and a scan made offline while it still waits; once sent,
	// what it answers is the bar of the next scan.
	const canUndoBar = isJustCounted || (notice?.kind === 'waiting' && waitingScans.includes(notice.visitor));

	return (
		<CameraScreen
			title="Kaart scannen"
			onClose={handleClose}
			action={hasSearchAction
				? {
					icon: 'user-search',
					ariaLabel: 'Zoek op gebruikersnaam',
					disabled: !canSearch,
					onClick: () => setIsSearchOpen(true),
				}
				: undefined}
			tag={isScannerVisible ? pill : undefined}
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
					text={KIND_TEXTS[event.kind].whoScans}
				/>
			)}

			{isScannerVisible && (
				<>
					<div className="badge-scan-body">
						<div className={classNames('badge-scan-camera', tab === 'today' && 'is-hidden')}>
							<Viewfinder
								videoRef={videoRef}
								hint={hint}
								icon={isCameraExpected ? undefined : cameraIcon}
								tone={frameTone}
							>
								<CameraHelp
									isBlocked={isBlocked}
									onStart={handleStart}
									onSearch={() => setIsSearchOpen(true)}
								/>
							</Viewfinder>
							{isPhone && isJustCounted && recentFaces.length > 0 && (
								<AvatarStack
									items={recentFaces}
									value="Net gescand"
								/>
							)}
							<div
								className="badge-scan-status"
								role="status"
							>
								{notice && (
									<ScanBar
										key={noticeCount}
										notice={notice}
										isShown={isNoticeShown}
										onOpen={setOpenResult}
										onUndo={canUndoBar ? handleUndoBar : undefined}
										isUndoPending={notice.kind === 'result' && notice.result.member_id === undoingMemberId}
									/>
								)}
							</div>
						</div>
						{hasEventParts && (
							<section
								className={classNames('badge-scan-today', tab === 'scan' && 'is-hidden')}
								data-colorset="white"
							>
								{event && (
									<TodayList
										event={event}
										scans={todayScans}
										eventCount={scanner.data?.scans.length ?? 0}
										query={query}
										onQueryChange={setQuery}
										onUndo={(scan) => undo({
											memberId: scan.member_id,
											name: scan.name,
										})}
										isUndoPending={todayScans[0]?.member_id === undoingMemberId}
									/>
								)}
							</section>
						)}
					</div>
					{hasEventParts && (
						<div className={classNames('badge-scan-tabs', !isCameraOn && 'is-invisible')}>
							<SegmentedControl
								items={[
									{
										value: 'scan',
										label: 'Scannen',
										icon: 'scan-line',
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

			{openResult && event && (
				<ScanResultSheet
					result={openResult}
					event={event}
					onNext={() => setOpenResult(undefined)}
					onUndo={() => undo({
						memberId: openResult.member_id,
						name: openResult.name,
					})}
					isUndoPending={openResult.member_id === undoingMemberId}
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
