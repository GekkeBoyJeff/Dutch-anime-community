'use client';

// 'use client' makes this page run in the browser: it listens to the game in the other window.

import { useEffect, useRef, useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

import DrawingView from '../DrawingView';
import { HEARTBEAT_MS, PUBLIC_SCREEN_CHANNEL, SILENCE_MS } from '../publicScreen';
import type { PublicScreenMessage, PublicScreenState } from '../publicScreen';
import type { DrawingStroke } from '../renderDrawing';
import { formatRoundTime } from '../savedRound';
import '../pictionary.scss';
import './scherm.scss';

// "Publieksscherm", at /dashboard/apps/pictionary/scherm/: the second window of Anime Pictionary, which the host drags to
// the beamer. It shows the audience only what they may see: "Raad de anime!" between rounds, the drawing as it is
// made, and the answer with DAC's stamp; never the hints. The game in the other window tells it what to show.

// The widest DAC's logo and Amelia are drawn.
const LOGO_SIZE = 96;
const AMELIA_SIZE = 240;

const PublicScreenPage = () => {
	const [state, setState] = useState<PublicScreenState | null>(null);
	const [live, setLive] = useState<DrawingStroke | null>(null);
	// When the game last said it was there. A ref, and the connection a boolean, so the page renders only when it flips.
	const lastPingAtRef = useRef(0);
	const [isConnected, setIsConnected] = useState(false);
	const [hasHeardGame, setHasHeardGame] = useState(false);
	const [isFullScreen, setIsFullScreen] = useState(false);
	// The game was there and is gone: its window closed, or it stopped answering.
	const hasGameLeft = hasHeardGame && !isConnected;

	useEffect(() => {
		const channel = new BroadcastChannel(PUBLIC_SCREEN_CHANNEL);
		const timer = window.setInterval(() => {
			setIsConnected((wasConnected) => wasConnected && Date.now() - lastPingAtRef.current < SILENCE_MS);
		}, HEARTBEAT_MS);
		const handleFullScreenChange = () => setIsFullScreen(Boolean(document.fullscreenElement));

		channel.onmessage = (event: MessageEvent<PublicScreenMessage>) => {
			const message = event.data;

			if (message.type === 'state') {
				setState(message.state);
			}

			if (message.type === 'live') {
				setLive(message.live);
			}

			if (message.type === 'ping') {
				channel.postMessage({ type: 'pong' } satisfies PublicScreenMessage);
				lastPingAtRef.current = Date.now();
				setIsConnected(true);
				setHasHeardGame(true);
			}

			if (message.type === 'closed') {
				setIsConnected(false);
			}
		};
		channel.postMessage({ type: 'hello' } satisfies PublicScreenMessage);
		document.addEventListener('fullscreenchange', handleFullScreenChange);

		return () => {
			window.clearInterval(timer);
			document.removeEventListener('fullscreenchange', handleFullScreenChange);
			channel.close();
		};
	}, []);

	// The browser allows full screen only after a press, so it is a button. A refused request leaves the window as it
	// is, with the button still there.
	const handleFullScreen = () => document.documentElement.requestFullscreen().catch(() => undefined);
	const isWaiting = !state || state.phase === 'waiting';

	return (
		<div
			className="scherm"
			data-colorset="white"
		>
			{isWaiting && !isFullScreen && (
				<div className="scherm-setup">
					<span className="scherm-icon">
						<Icon name="monitor" />
					</span>
					<Title
						text="Publieksscherm"
						size={2}
						element="h1"
					/>
					<p className="body scherm-text">
						Sleep dit venster naar de beamer of het grote scherm en zet het op volledig scherm. Het publiek ziet hier alleen de tekening.
					</p>
					<Button
						variant="text"
						value="Volledig scherm"
						icon="expand"
						iconPosition="start"
						onClick={handleFullScreen}
					/>
					{isConnected ? (
						<Tag
							value="Verbonden met Anime Pictionary in je andere venster"
							tone="good"
							isPill
						/>
					) : (
						<Tag
							value="Open Anime Pictionary in je andere venster"
							isPill
						/>
					)}
				</div>
			)}
			{isWaiting && isFullScreen && (
				<div className="scherm-waiting">
					<Media
						variant="plain"
						src="/media/dac-logo-cutout.svg"
						alt="DAC"
						size={LOGO_SIZE}
						ratio="1by1"
						mode="fit"
						className="scherm-logo"
					/>
					<p className="body is-large scherm-app">Anime Pictionary</p>
					<Title
						text="Raad de anime!"
						size="jumbo"
						element="h1"
					/>
					<p className="body is-large scherm-text">Zo meteen tekent iemand iets uit een anime. Weet jij welke?</p>
					<Media
						variant="plain"
						src="/media/amelia-gluurt.webp"
						alt=""
						size={AMELIA_SIZE}
						ratio="1by1"
						className="scherm-amelia"
					/>
				</div>
			)}
			{state?.phase === 'drawing' && (
				<div className="scherm-drawing">
					<DrawingView
						drawing={{
							...state.drawing,
							live,
						}}
					/>
				</div>
			)}
			{state?.phase === 'answer' && (
				<div className="scherm-answer">
					<div className="scherm-paper">
						<DrawingView
							drawing={state.drawing}
						/>
					</div>
					<div className="scherm-solution">
						{state.answer.guessedAfterSeconds === null ? (
							<Tag
								value="Niet geraden"
								isPill
							/>
						) : (
							<Tag
								value={`Geraden in ${formatRoundTime(state.answer.guessedAfterSeconds)}`}
								tone="good"
								isPill
							/>
						)}
						<p className="body is-large scherm-text">Het was</p>
						<Title
							text={state.answer.title}
							size="jumbo"
							element="h1"
						/>
						<div className="scherm-stamp">
							<Media
								variant="plain"
								src="/media/dac-logo-cutout.svg"
								alt="DAC"
								size={LOGO_SIZE}
								ratio="1by1"
								mode="fit"
							/>
							<p className="body is-large scherm-event">
								{state.answer.eventName && <strong>{state.answer.eventName}</strong>}
								<span className="scherm-day">{state.answer.day}</span>
							</p>
						</div>
					</div>
				</div>
			)}
			{hasGameLeft && (
				<p
					className="body is-small scherm-closed"
					// A screen reader says it as soon as it appears.
					role="status"
				>
					<Icon name="eye-off" />
					Het tekenvenster is dicht. Open Anime Pictionary opnieuw in het dashboard.
				</p>
			)}
		</div>
	);
};

export default PublicScreenPage;
