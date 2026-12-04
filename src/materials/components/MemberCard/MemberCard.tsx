'use client';

// MemberCard is the card every DAC member gets when they log in: on the front their photo, name, Discord handle,
// favourite anime and how often the card was scanned at the DAC stand at a convention (or, for someone in the team, who
// is at the stand to work, the group they are in); on the back the QR code that is scanned there. Its colour and
// pattern come from the member's rank, and a supporter (someone who gave on Ko-fi) gets a rim in the metal of their
// tier.

// 'use client' makes this component also run in the browser: the side that shows, the drag and the 3D scene are state
// and effects that only exist there.
import { create as createQrCode } from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnimationEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { Colorset } from '@/materials/basics/Section/Section';

import { canUseWebGL, createCardScene, startCardLoop, VIEW_DISTANCE } from './createCardScene';
import type { CardMotion, CardScene } from './createCardScene';

// The ranks of DAC, which decide the card's colour, pattern and frame (the rank colours in theme.scss). Members
// are light beige; the event team (stand staff, event manager) has its own colours; a trial yakuza, a moderator in
// training, is light purple; the moderators (yakuza) are dark purple with a silver frame, and the two leads (hoofd
// yakuza, oyabun) get gold.
export type MemberCardRank =
	| 'member'
	| 'stand-staff'
	| 'event-manager'
	| 'trial-yakuza'
	| 'yakuza'
	| 'head-yakuza'
	| 'oyabun';

// The supporter tiers, from the total someone ever gave on Ko-fi, from small to large: Shatei silver, Kaikei gold,
// Kyoudai opal, with the name in gold foil and the emblem in gold.
export type MemberCardTier = 'shatei' | 'kaikei' | 'kyoudai';

// The two sizes of the card: l on every screen; m smaller on a phone, so a card fits beside the margins, and l from the
// tablet width up, where there is room. Each has its own type, so a card is never scaled.
export type MemberCardSize = 'l' | 'm';

// Whether a member gave a name of their own, or their name is only their Discord username. Who shows the username under
// the name (the team card, CardViewer) leaves it out when it would only repeat the name.
export const hasOwnName = (card: MemberCardProps): boolean => {
	const username = card.handle.replace(/^@/, '');

	return card.name.toLocaleLowerCase() !== username.toLocaleLowerCase();
};

// The two sides of the card: the front with the member, the back with the QR code.
export type MemberCardSide = 'front' | 'back';

export type MemberCardProps = {
	// The rank, which decides how the card looks.
	rank: MemberCardRank;
	// The rank as it is written on the card, e.g. "Lid" or "Hoofd yakuza".
	rankLabel: string;
	// The member's name as it shows on the card.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// The favourite anime, as long as the member likes.
	favoriteAnime: string;
	// How many times the card was scanned at the DAC stand.
	visits: number;
	// The group of the team the member is in, e.g. 'De moderatie'. It stands at the foot as "In het team" in place of
	// the visits: someone in the team is at the stand to work. Defaults to none, which shows the visits.
	teamGroup?: string;
	// The photo the member picked for their card: their Discord photo. Without it (no Discord photo, or they keep theirs
	// hidden) the card shows Amelia.
	photoUrl?: string;
	// The supporter tier, if the member ever gave on Ko-fi. Defaults to none.
	tier?: MemberCardTier;
	// The tier as the card writes it at the foot, for a page that names its tiers itself, such as the amounts on Steun
	// DAC. Defaults to the tier's own name: Shatei, Kaikei or Kyoudai.
	tierLabel?: string;
	// The card's own code (the member's card_token), drawn as the QR code on the back, which the stand scans.
	cardToken?: string;
	// What the member wrote about themselves under "Jij › Gegevens", on the back of a card without its code: someone's
	// card on Het team. Without it that back says they wrote nothing yet. A card with its code shows the QR code there.
	about?: string;
	// The empty card of the login page, that signing in fills: the words in grey and no photo. Defaults to false.
	isEmpty?: boolean;
	// The size (see MemberCardSize): l, or m, which is m on a phone and l from the tablet width up. Defaults to l.
	size?: MemberCardSize;
	// A card you can play with: it tilts towards the pointer with a light over it, and turns around in 3D when you
	// drag it, tap it, press the arrow keys or the switch below it. Only where the card itself is the subject.
	// Defaults to false.
	isInteractive?: boolean;
	// Called by a tap or click on an interactive card in place of turning it, such as opening the card in the large
	// view on a phone. Dragging, the arrow keys and the switch below still turn it. Leave it out and a tap turns the card.
	onTap?: () => void;
	// Called with the side that shows each time an interactive card turns, for a consumer that changes around the card
	// while its back shows. Defaults to none.
	onSideChange?: (side: MemberCardSide) => void;
	// Lets an interactive card turn round: by dragging, a tap, the arrow keys and the switch. Off, it only tilts towards
	// the pointer with the light over it, for a card that is not the visitor's own: its back is the member's scan code.
	// Defaults to true.
	canTurn?: boolean;
	// The angle in degrees an interactive card swings in from when it appears: 90 or -90 starts it on its edge, and the
	// spring of a turn brings it to its front. Without 3D it is there at once. Defaults to none.
	turnIn?: number;
	// Shows "Voorkant" and "Achterkant" under an interactive card, as in the large view and on "Jij". Without it the card itself
	// is the stop for the keyboard (the arrow keys turn it). Defaults to false.
	hasSideSwitch?: boolean;
	// A short line under an interactive card that says it can be turned, e.g. "Sleep om je kaart te draaien".
	// Without it there is no line.
	dragHint?: string;
	// A short line under an interactive card while its back shows, in place of dragHint, e.g. "Scherm op vol licht,
	// zodat de scanner hem leest". Without it dragHint stays.
	backHint?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The two sides, as the switch under an interactive card names them.
const SIDE_LABELS: Record<MemberCardSide, string> = {
	front: 'Voorkant',
	back: 'Achterkant',
};

// The tier names the card writes when the consumer gives none.
const TIER_LABELS: Record<MemberCardTier, string> = {
	shatei: 'Shatei',
	kaikei: 'Kaikei',
	kyoudai: 'Kyoudai',
};

// The colours and lines of each rank come from a colorset, so the text on a dark card is light and on a light card
// dark. The colorsets are the ones in theme.scss.
const RANK_COLORSETS: Record<MemberCardRank, Colorset> = {
	member: 'secondary',
	'stand-staff': 'primary',
	'event-manager': 'primary',
	'trial-yakuza': 'light',
	yakuza: 'dark',
	'head-yakuza': 'dark',
	oyabun: 'dark',
};

// The ranks with a metal frame; their edge is lit as metal.
const METAL_RANKS: MemberCardRank[] = ['yakuza', 'head-yakuza', 'oyabun'];

// A name of more than this many letters steps down to a smaller size, so it fits on two lines.
const LONG_NAME_LENGTH = 18;

// How far the card tilts towards the pointer at most, in degrees.
const MAX_TILT = 10;

// How far (in CSS pixels) the pointer has to move while pressed before it counts as a drag and not a tap.
const DRAG_THRESHOLD = 6;

// Without 3D a drag does not animate; a drag over this share of the card's width shows the other face at once.
const FLAT_FLIP_SHARE = 0.25;

// When you let go, the card lands on the face nearest to where it would be this many seconds later at the speed
// of your swipe: a quick flick turns it over, a slow drag that stops before the side falls back.
const THROW_TIME = 0.2;

// Which face shows at a turn around the vertical axis: 0 is the front, 180 the back, 360 the front again, and
// so on in both directions.
const getSideAtTurn = (turn: number): MemberCardSide => (Math.abs(Math.round(turn / 180)) % 2 === 1 ? 'back' : 'front');

// One press of the pointer on the card, from pointerdown to pointerup.
type CardDrag = {
	// The pointer that pressed, so a second finger on the card does not take over the drag.
	pointerId: number;
	// Where the pointer went down, to tell a tap from a drag and to measure a drag on the flat card.
	downX: number;
	downY: number;
	// Whether it moved further than DRAG_THRESHOLD: then it is a drag, and the click that follows does not turn.
	hasMoved: boolean;
	// From where the turn is measured: the pointer's x and the card's turn when the drag began.
	fromX: number;
	fromTurn: number;
	// The card's width: dragging across the whole card turns it half way round (180 degrees).
	width: number;
	// How far the pointer is from where it went down, horizontally.
	distanceX: number;
};

// A QR code as one SVG path: `size` squares wide and high, the dark squares in `path`.
type QrCodeDrawing = {
	size: number;
	path: string;
};

// Draws the QR code of a text, one unit per square.
const drawQrCode = (text: string): QrCodeDrawing => {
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

type CardFaceDecorationProps = {
	// The rank: the oyabun's card has a second, inner frame.
	rank: MemberCardRank;
	// The rank as it is written in the corner, e.g. "Lid".
	rankLabel: string;
	// The supporter tier whose rim shows now. Defaults to none.
	tier?: MemberCardTier;
	// The rim the card had before a change of tier, which stays under the new rim (or fades out) until its animation
	// ends. Defaults to none.
	previousTier?: MemberCardTier;
	// How many new tiers the card has shown; each one remounts the new rim, so its animation plays again.
	tierReveals: number;
	// Called when a rim's reveal or fade ends, so the old rim can go.
	onRimAnimationEnd: (event: AnimationEvent<HTMLSpanElement>) => void;
};

// What both faces of the card share: the pattern and the mark of the rank, the frame, the supporter rim, the shine and
// the light, and the head with the DAC logo and the rank.
const CardFaceDecoration = ({
	rank,
	rankLabel,
	tier,
	previousTier,
	tierReveals,
	onRimAnimationEnd,
}: CardFaceDecorationProps) => {
	return (
		<>
			<span className="member-card-pattern" />
			<span className="member-card-mark" />
			<span className="member-card-frame" />
			{rank === 'oyabun' && (
				<span className="member-card-frame is-inner" />
			)}
			{previousTier && (
				<span
					className={classNames('member-card-rim', `is-${previousTier}`, !tier && 'is-leaving')}
					onAnimationEnd={onRimAnimationEnd}
				/>
			)}
			{/* The reveal animates the angle up to which the new rim has flowed round. The stylesheet registers that angle
			    with @property, so it moves smoothly; a plain custom property would jump from start to end. */}
			{tier && (
				<span
					key={tierReveals}
					className={classNames('member-card-rim', `is-${tier}`, tierReveals > 0 && 'is-revealing')}
					onAnimationEnd={onRimAnimationEnd}
				/>
			)}
			<span className="member-card-shine" />
			<span className="member-card-light" />

			<div className="member-card-head">
				<span className="member-card-brand">
					<span className="member-card-logo" />
					<span className="member-card-brand-text">Dutch Anime Community</span>
				</span>
				<span className="member-card-role">
					<span className="member-card-role-dot" />
					{rankLabel}
				</span>
			</div>
		</>
	);
};

type CardFaceProps = CardFaceDecorationProps & {
	// Which side this is.
	side: MemberCardSide;
	// Whether this side faces the viewer now; the other side is hidden from screen readers and the keyboard.
	isVisible: boolean;
	// What is on this side.
	children: ReactNode;
};

// One side of the card: the colours of the rank, what both sides share, and what is on this side.
const CardFace = ({
	side,
	isVisible,
	children,
	...decoration
}: CardFaceProps) => (
	<div
		className={classNames('member-card-face', `is-${side}`)}
		data-colorset={RANK_COLORSETS[decoration.rank]}
		aria-hidden={!isVisible}
		inert={!isVisible}
	>
		<CardFaceDecoration {...decoration} />
		{children}
	</div>
);

type CardFrontProps = {
	// The member's name as it shows on the card.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// The favourite anime. Empty: no line for it.
	favoriteAnime: string;
	// The photo the member picked. Without it the card shows Amelia.
	photoUrl?: string;
	// The empty card of the login page: no photo.
	isEmpty: boolean;
	// The group of the team, shown at the foot in place of the visits. Defaults to none.
	teamGroup?: string;
	// How many times the card was scanned at the DAC stand.
	visits: number;
	// The supporter tier's name, written at the foot: 'Kaikei'. Defaults to none.
	tierLabel?: string;
};

// The front: the member's photo in its ring, name, handle and favourite anime, and at the foot the visits (or the group
// of the team) and the supporter tier.
const CardFront = ({
	name,
	handle,
	favoriteAnime,
	photoUrl,
	isEmpty,
	teamGroup,
	visits,
	tierLabel,
}: CardFrontProps) => (
	<>
		<div className="member-card-photo">
			<span className="member-card-ring" />
			{/* The photo lets the pointer pass through (the stylesheet), so dragging the card never drags the photo away. */}
			{isEmpty ? (
				<span className="member-card-photo-empty">
					<Icon name="user" />
				</span>
			) : (
				<Media
					src={photoUrl || AMELIA_PHOTO}
					alt=""
					size={104}
					ratio="1by1"
				/>
			)}
		</div>

		<p className="member-card-name">{name}</p>
		<p className="member-card-handle">{handle}</p>

		{favoriteAnime && (
			<div className="member-card-favorite">
				<p className="member-card-label">Favoriete anime</p>
				<p className="member-card-favorite-title">{favoriteAnime}</p>
			</div>
		)}

		<div className="member-card-foot">
			{teamGroup ? (
				<div className="member-card-team">
					<p className="member-card-label">In het team</p>
					<p className="member-card-team-title">{teamGroup}</p>
				</div>
			) : (
				<p className="member-card-visits">
					<span className="member-card-count">{visits}</span>
					<span className="member-card-visits-text">
						keer bij de
						<br />
						DAC-stand
					</span>
				</p>
			)}
			{tierLabel && (
				<p className="member-card-supporter">
					<span className="member-card-tier">{tierLabel}</span>
					supporter
				</p>
			)}
		</div>
	</>
);

type CardBackProps = {
	// The QR code of the member's own card. Defaults to none: someone else's card, which shows what they wrote.
	qrCode?: QrCodeDrawing;
	// The member's name, in the QR code's name for a screen reader.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// What the member wrote about themselves. Defaults to none.
	about?: string;
};

// The back: on the member's own card the QR code that the stand scans; on anyone else's card (on Het team) what that
// person wrote about themselves.
const CardBack = ({
	qrCode,
	name,
	handle,
	about,
}: CardBackProps) => {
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

const MemberCard = ({
	rank,
	rankLabel,
	name,
	handle,
	favoriteAnime,
	visits,
	teamGroup,
	photoUrl,
	tier,
	tierLabel,
	cardToken,
	about,
	isEmpty = false,
	size = 'l',
	isInteractive = false,
	onTap,
	onSideChange,
	canTurn = true,
	turnIn,
	hasSideSwitch = false,
	dragHint,
	backHint,
	className,
}: MemberCardProps) => {
	// The card is a stop in the Tab order only when there is no switch under it to turn it with.
	const bodyTabIndex = hasSideSwitch ? -1 : 0;
	const [visibleSide, setVisibleSide] = useState<MemberCardSide>('front');
	const qrCode = useMemo(() => (cardToken ? drawQrCode(cardToken) : undefined), [cardToken]);
	const [is3d, setIs3d] = useState(false);
	const bodyRef = useRef<HTMLDivElement>(null);
	const turnRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	// Where the card is turning to and where it is now (see CardMotion), and a way to start the animation. Both are
	// refs: they keep their value between renders, and changing them does not render again, which the animation loop
	// needs as it reads them on every frame.
	const motionRef = useRef<CardMotion>({
		tiltX: 0,
		tiltY: 0,
		light: {
			x: 0.5,
			y: 0.3,
		},
		restTurn: 0,
		dragTurn: null,
		turn: 0,
		turnSpeed: 0,
	});
	const wakeRef = useRef<(() => void) | null>(null);
	// Gives the three.js edge the colour of the current tier and draws it; set while the 3D scene runs.
	const recolorRef = useRef<(() => void) | null>(null);
	// The press of the pointer that is going on now, if any, and whether the last press was a drag (then the click
	// that the browser sends after it must not turn the card a second time).
	const dragRef = useRef<CardDrag | null>(null);
	const draggedRef = useRef(false);

	const isMetal = METAL_RANKS.includes(rank) || Boolean(tier);

	// A change of tier while the card is on screen is animated. `previousTier` is the rim the card had before: it stays
	// under the new rim while that flows round the card, or fades out when there is no new tier, and goes once that
	// animation ends. `tierReveals` counts the new tiers; each one remounts the new rim (its `key`), so its animation
	// plays again. Before the first change nothing animates, so a page does not open with it. Setting state during the
	// render, when the prop changed, is React's way to follow a new prop without an extra effect.
	const [lastTier, setLastTier] = useState(tier);
	const [previousTier, setPreviousTier] = useState<MemberCardTier | undefined>(undefined);
	const [tierReveals, setTierReveals] = useState(0);

	if (tier !== lastTier) {
		setLastTier(tier);
		setPreviousTier(lastTier);

		if (tier) {
			setTierReveals(tierReveals + 1);
		}
	}

	// The old rim can go once the new one is round (or the old one has faded). The Kyoudai rim's slow play of colour
	// never ends, so only the end of the reveal or the fade counts.
	const handleRimAnimationEnd = (event: AnimationEvent<HTMLSpanElement>) => {
		if (event.animationName === 'member-card-reveal' || event.animationName === 'member-card-leave') {
			setPreviousTier(undefined);
		}
	};

	// The edge is drawn by three.js, which does not follow CSS by itself: after a new tier it takes the new colour.
	useEffect(() => {
		recolorRef.current?.();
	}, [tier]);

	// When the side changes from outside the loop (the switch or a tap), the card turns on by half a
	// turn, always the same way round. A drag or an arrow key has already set the face it rests on, so then the
	// side matches and nothing changes here.
	useEffect(() => {
		const motion = motionRef.current;

		if (getSideAtTurn(motion.restTurn) !== visibleSide) {
			motion.restTurn += 180;
		}

		wakeRef.current?.();
	}, [visibleSide]);

	// Loads three.js and starts the scene, only for an interactive card, with WebGL, without reduced motion. The two faces
	// stay real HTML, so the text is crisp and read by screen readers; CSS turns them in 3D, the front half the card's
	// thickness in front of the middle and the back half behind it. three.js draws only what HTML cannot: the edge between
	// the faces, as a rounded slab as thick as a bank card, lit by a light that follows the pointer. CSS and three.js use
	// the same view distance and rotation, so the edge meets the faces, and the card never becomes 0 px wide while it
	// turns. Without WebGL, or with less motion asked for, the card stays flat. The function the effect returns stops the
	// loop and frees three.js when the card goes or these values change.
	useEffect(() => {
		const body = bodyRef.current;
		// A card that swings in stands on its edge (the style on its turn) until the loop turns it. Without 3D that
		// style goes, so the flat card shows at once.
		const showFlat = () => turnRef.current?.style.removeProperty('transform');

		if (!isInteractive || !body) {
			showFlat();

			return undefined;
		}

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !canUseWebGL()) {
			showFlat();

			return undefined;
		}

		let isCancelled = false;
		let cleanUp = () => {};

		void import('three').then((THREE) => {
			if (isCancelled) {
				return;
			}

			setIs3d(true);

			// The canvas exists once React has rendered the 3D card. That is usually before the next frame, but not
			// always (a slow device), so this waits a frame at a time until it is there.
			const start = () => {
				const canvas = canvasRef.current;
				const turn = turnRef.current;

				if (isCancelled) {
					return;
				}

				if (!canvas || !turn) {
					requestAnimationFrame(start);

					return;
				}

				let cardScene: CardScene;

				try {
					cardScene = createCardScene(THREE, canvas, body, isMetal);
				} catch {
					setIs3d(false);
					showFlat();

					return;
				}

				const loop = startCardLoop(cardScene, turn, body, motionRef.current);

				if (turnIn !== undefined) {
					motionRef.current.turn = turnIn;
				}

				wakeRef.current = loop.wake;
				recolorRef.current = loop.recolor;
				loop.wake();

				cleanUp = () => {
					loop.stop();
					cardScene.dispose();
					wakeRef.current = null;
					recolorRef.current = null;
				};
			};

			requestAnimationFrame(start);
		});

		return () => {
			isCancelled = true;
			cleanUp();
		};
	}, [isInteractive, isMetal, turnIn]);

	// A press on the card: it may become a tap (which turns the card through the click) or a drag.
	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		// Only the main button of a mouse; a finger and the tip of a pen are button 0 as well.
		if (event.button !== 0) {
			return;
		}

		draggedRef.current = false;
		dragRef.current = {
			pointerId: event.pointerId,
			downX: event.clientX,
			downY: event.clientY,
			hasMoved: false,
			fromX: event.clientX,
			fromTurn: motionRef.current.turn,
			width: event.currentTarget.offsetWidth,
			distanceX: 0,
		};
	};

	// The pointer moves over the card: while it is pressed this drags the card round, otherwise the card tilts
	// towards a mouse or pen, and the light moves with it.
	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		// Where the pointer is on the card, from 0 to 1, kept on the card when a drag goes past its edge.
		const x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
		const y = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1);
		const motion = motionRef.current;
		const drag = dragRef.current;

		if (drag && drag.pointerId === event.pointerId) {
			drag.distanceX = event.clientX - drag.downX;

			if (!drag.hasMoved) {
				if (Math.hypot(drag.distanceX, event.clientY - drag.downY) < DRAG_THRESHOLD) {
					return;
				}

				// From here on it is a drag. Capturing the pointer keeps its events coming to the card even when it
				// leaves the card or the window, until it is let go. The turn is measured from this point, so the
				// card does not jump by the threshold.
				drag.hasMoved = true;
				draggedRef.current = true;
				drag.fromX = event.clientX;
				drag.fromTurn = motion.turn;
				event.currentTarget.setPointerCapture(event.pointerId);
			}

			if (is3d) {
				// Across the whole card is half a turn, so the point under the pointer stays about under it. Up and
				// down only tilts it a little, as hovering does; the tilt to the side is the drag itself.
				motion.dragTurn = drag.fromTurn + (event.clientX - drag.fromX) / drag.width * 180;
				motion.tiltX = (0.5 - y) * 2 * MAX_TILT;
				motion.tiltY = 0;
				motion.light = {
					x,
					y,
				};
				wakeRef.current?.();
			}

			return;
		}

		// A finger has no hover, so it does not tilt the card.
		if (!is3d || event.pointerType === 'touch') {
			return;
		}

		motion.tiltX = (0.5 - y) * 2 * MAX_TILT;
		motion.tiltY = (x - 0.5) * 2 * MAX_TILT;
		motion.light = {
			x,
			y,
		};
		event.currentTarget.style.setProperty('--member-card-light-x', `${x * 100}%`);
		event.currentTarget.style.setProperty('--member-card-light-y', `${y * 100}%`);
		wakeRef.current?.();
	};

	// Shows that side and tells the consumer.
	const showSide = (side: MemberCardSide) => {
		setVisibleSide(side);
		onSideChange?.(side);
	};

	// The pointer is let go (pointerup), or the browser took it over, e.g. to scroll the page (pointercancel). The
	// pointer capture ends by itself.
	const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;

		if (!drag || drag.pointerId !== event.pointerId) {
			return;
		}

		dragRef.current = null;

		// A tap: the click that follows turns the card.
		if (!drag.hasMoved) {
			return;
		}

		if (!is3d) {
			// The flat card does not animate: a long enough drag shows the other face at once.
			if (Math.abs(drag.distanceX) > drag.width * FLAT_FLIP_SHARE) {
				handleTurn();
			}

			return;
		}

		// Lands on the face nearest to where the swipe would take the card (THROW_TIME), but never more than one
		// face past the nearest one, so a hard flick does not spin it round and round.
		const motion = motionRef.current;
		const held = motion.dragTurn ?? motion.turn;
		const nearest = Math.round(held / 180) * 180;
		const thrown = Math.round((held + motion.turnSpeed * THROW_TIME) / 180) * 180;
		motion.restTurn = Math.min(Math.max(thrown, nearest - 180), nearest + 180);
		motion.dragTurn = null;
		showSide(getSideAtTurn(motion.restTurn));
		wakeRef.current?.();
	};

	const handlePointerLeave = () => {
		motionRef.current.tiltX = 0;
		motionRef.current.tiltY = 0;
		wakeRef.current?.();
	};

	const handleTurn = () => {
		showSide(visibleSide === 'front' ? 'back' : 'front');
	};

	// A click on the card turns it, unless the click ends a drag: the drag has turned it already.
	const handleCardClick = () => {
		if (draggedRef.current) {
			draggedRef.current = false;

			return;
		}

		if (onTap) {
			onTap();

			return;
		}

		handleTurn();
	};

	// Arrow left and right turn the card half a turn that way, while the card or its switch has focus.
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
			return;
		}

		// Alt + arrow is the browser's back and forward.
		if (event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}

		// Stops the page from scrolling sideways.
		event.preventDefault();
		const motion = motionRef.current;
		motion.restTurn += event.key === 'ArrowRight' ? 180 : -180;
		showSide(getSideAtTurn(motion.restTurn));
		wakeRef.current?.();
	};

	// Without 3D only the side that shows is drawn; in 3D both are, back to back.
	const isFrontShown = is3d || visibleSide === 'front';
	const isBackShown = is3d || visibleSide === 'back';
	const isTurnable = isInteractive && canTurn;
	// What both sides show around their own content.
	const faceDecoration = {
		rank,
		rankLabel,
		tier,
		previousTier,
		tierReveals,
		onRimAnimationEnd: handleRimAnimationEnd,
	};

	return (
		<div
			className={classNames(
				'member-card',
				`is-${size}`,
				`is-${rank}`,
				tier && `is-${tier}`,
				name.length > LONG_NAME_LENGTH && 'has-long-name',
				(rank !== 'member' || tier) && 'has-shine',
				isEmpty && 'is-empty',
				isTurnable && 'is-interactive',
				is3d && 'is-3d',
				// Lets a surrounding view react to the back (the full-screen view turns white for the scanner).
				visibleSide === 'back' && 'is-turned',
				className,
			)}
			onKeyDown={isTurnable ? handleKeyDown : undefined}
		>
			{/* With the switch below, tabIndex -1: a click on the card gives it focus, so the arrow keys work after it,
			without a second stop in the Tab order (the switch is the one for the keyboard). Without the switch the card is
			that stop, named for a screen reader. The stylesheet keeps the card's text from being selected (Safari needs its
			own prefix for that; screen readers still read the text), and lets the browser scroll the page up and down, so
			only a sideways swipe turns the card. */}
			<div
				ref={bodyRef}
				className="member-card-body"
				style={is3d ? { perspective: VIEW_DISTANCE } : undefined}
				tabIndex={isTurnable ? bodyTabIndex : undefined}
				aria-label={isTurnable && !hasSideSwitch ? 'Je kaart. Draai hem met de pijltjes.' : undefined}
				onPointerDown={isTurnable ? handlePointerDown : undefined}
				onPointerMove={isInteractive ? handlePointerMove : undefined}
				onPointerUp={isTurnable ? handlePointerEnd : undefined}
				onPointerCancel={isTurnable ? handlePointerEnd : undefined}
				onPointerLeave={isInteractive ? handlePointerLeave : undefined}
				onClick={isTurnable ? handleCardClick : undefined}
			>
				{is3d && (
					<canvas
						ref={canvasRef}
						className="member-card-edge"
						aria-hidden="true"
					/>
				)}
				<div
					ref={turnRef}
					className="member-card-turn"
					style={turnIn === undefined ? undefined : { transform: `rotateY(${turnIn}deg)` }}
				>
					{isFrontShown && (
						<CardFace
							side="front"
							isVisible={visibleSide === 'front'}
							{...faceDecoration}
						>
							<CardFront
								name={name}
								handle={handle}
								favoriteAnime={favoriteAnime}
								photoUrl={photoUrl}
								isEmpty={isEmpty}
								teamGroup={teamGroup}
								visits={visits}
								tierLabel={tier && (tierLabel ?? TIER_LABELS[tier])}
							/>
						</CardFace>
					)}

					{/* In 3D the stylesheet turns the back round with its own property, apart from its distance behind the
					    middle, so the back stays hidden even before three.js has measured the card's thickness. */}
					{isBackShown && (
						<CardFace
							side="back"
							isVisible={visibleSide === 'back'}
							{...faceDecoration}
						>
							<CardBack
								qrCode={qrCode}
								name={name}
								handle={handle}
								about={about}
							/>
						</CardFace>
					)}
				</div>
			</div>

			{/* The switch between the two sides: the same as tapping the card, for the keyboard and for anyone who does
			not guess that the card itself turns. */}
			{isTurnable && hasSideSwitch && (
				<div
					className="member-card-sides"
					role="group"
					aria-label="Kant van de kaart"
				>
					{(['front', 'back'] as const).map((option) => (
						<Interactive
							key={option}
							value={SIDE_LABELS[option]}
							ariaPressed={visibleSide === option}
							onClick={() => showSide(option)}
						/>
					))}
				</div>
			)}

			{isTurnable && visibleSide === 'back' && backHint && (
				<p className="member-card-hint">
					<Icon name="sun" />
					{backHint}
				</p>
			)}

			{isTurnable && (visibleSide === 'front' || !backHint) && dragHint && (
				<p className="member-card-hint">
					<Icon name="rotate" />
					{dragHint}
				</p>
			)}
		</div>
	);
};

export default MemberCard;
