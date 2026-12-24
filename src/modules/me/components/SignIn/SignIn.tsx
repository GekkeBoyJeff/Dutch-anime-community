'use client';

// 'use client': this runs in the browser, because the session lives there; the site is a static export, so no server
// knows who is signed in.

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { getSession, followSession, signInWithDiscord, signInWithPassword, syncDiscordRank } from '@/data/session';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { DASHBOARD_URL } from '@/lib/dashboardModules';
import { isInstalledApp } from '@/lib/isInstalledApp';
import { isIos } from '@/lib/isIos';
import { FINISH_CARD_URL } from '@/lib/urls/buildOwnUrls';
import Alert from '@/materials/basics/Alert/Alert';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Progress from '@/materials/basics/Progress/Progress';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import SplashStage from '@/materials/components/SplashStage/SplashStage';
import Field from '@/materials/forms/Field/Field';
import Form from '@/materials/forms/Form/Form';
import type { FormValues } from '@/materials/forms/Form/Form';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { isCardUnfinished } from '@/modules/me/data/ownDetails';
import CardStage from '@/modules/members/components/CardStage/CardStage';

// The DAC server on Discord, for whoever is not a member yet.
const DISCORD_URL = 'https://discord.gg/dutchanimecommunity';

// Remembers ?terug= while you are away at Discord: Discord sends you back to plain /login/, so the parameter would be
// lost otherwise. In localStorage, because the Discord app on a phone sends you back in a new tab. Every sign-in sets it
// anew or takes it away, so it never leads to a page of an earlier visit.
const DESTINATION_STORAGE_KEY = 'dac-login:return-path';

// Turns ?terug= into a path on this site, or the dashboard when it is missing or points elsewhere.
// Never pass an address from the URL on unchecked: /login/?terug=https://evil.example would otherwise
// send someone who just signed in to another site (an "open redirect").
const getSafeDestination = (returnPath: string | null): string => {
	if (!returnPath || !URL.canParse(returnPath, window.location.origin)) {
		return DASHBOARD_URL;
	}

	// Resolving against this site turns "//evil.example" and "https://…" into another origin, which is refused.
	const url = new URL(returnPath, window.location.origin);

	if (url.origin !== window.location.origin) {
		return DASHBOARD_URL;
	}

	const path = `${url.pathname}${url.search}${url.hash}`;

	// A path such as "/.//evil.example" has this origin but normalises to "//evil.example", which the browser
	// reads as another site (a protocol-relative address). Only a path with exactly one leading slash is kept.
	if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
		return DASHBOARD_URL;
	}

	return path;
};

// Whether this is `next dev`. A constant the build fills in, so in `npm run build` the test sign-in below is dead code
// and the bundler leaves it out of the site altogether.
const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

// Whether the page runs on this computer. A store that never changes, read through useSyncExternalStore so the
// server render (false) and the browser agree while hydrating.
const subscribeToNothing = () => () => {};
const isOnThisComputer = () => ['localhost', '127.0.0.1'].includes(window.location.hostname);
const isNeverInTheBuild = () => false;

// Whether this is the app on the home screen of an iPhone, which shares nothing with Safari.
const isIphoneApp = () => isInstalledApp() && isIos();

// Signs in with the e-mail address and password of a test account (one per rank in the test project), so the
// dashboard can be tried as every rank without ten Discord accounts. The accounts and their password live only in the
// test project's database and in .env.local, never in this code: the repository is public. Only in `next dev` on
// localhost; the production build does not contain this at all.
const TestAccountSignIn = () => {
	const isLocal = useSyncExternalStore(subscribeToNothing, isOnThisComputer, isNeverInTheBuild);
	const [hasFailed, setHasFailed] = useState(false);

	if (!isLocal) {
		return null;
	}

	// The login page's own listener notices the new session and continues from there.
	const handleSignIn = async (values: FormValues) => {
		const { error } = await signInWithPassword(String(values.email), String(values.password));

		setHasFailed(Boolean(error));
	};

	return (
		<>
			<Title
				element="h2"
				size={4}
				value="Inloggen als testaccount"
			/>
			{hasFailed && (
				<p className="body">Inloggen is niet gelukt. Kloppen het adres en het wachtwoord van het testaccount?</p>
			)}
			<Form onSubmit={handleSignIn}>
				<Field
					label="E-mail"
					name="email"
				>
					<TextInput
						type="email"
						size="small"
						autoComplete="username"
						required
					/>
				</Field>
				<Field
					label="Wachtwoord"
					name="password"
				>
					<TextInput
						type="password"
						size="small"
						autoComplete="current-password"
						required
					/>
				</Field>
				<Button
					type="submit"
					variant="outline"
					size="small"
					value="Inloggen"
				/>
			</Form>
		</>
	);
};

// The Discord button, what DAC asks for, and for whoever is not a member yet the way to the Discord server.
const DiscordSignIn = ({ onSignIn }: { onSignIn: () => void }) => (
	<>
		<Button
			variant="discord"
			icon="discord"
			iconPosition="start"
			value="Inloggen met Discord"
			onClick={onSignIn}
		/>
		<p className="body is-small sign-in-note">
			We vragen alleen je Discord-naam, profielfoto en je rollen in de DAC-server.
		</p>
		<p className="body sign-in-join">
			<span>Nog geen lid?</span>
			<Link
				value="Join eerst de Discord"
				url={DISCORD_URL}
				target="_blank"
				icon="arrow-up-right"
			/>
		</p>
	</>
);

/**
 * SignIn is the head of "Inloggen": signing in with Discord, beside the empty member card that signing in fills. It
 * says what you get by signing in and what DAC asks for, and shows whoever is not a member yet the way to the Discord
 * server. In the installed app it fills the screen without the site around it: the stage of the splash screen with
 * Amelia, and the same words on a white sheet at the foot.
 *
 * Signing in is done entirely by Supabase Auth: it sends you to Discord, Discord sends you back here, and the Supabase
 * client turns that into a session. Once there is a session, this page asks the Edge Function discord-sync to copy your
 * rank from the DAC Discord server, and then sends you on: to the page in ?terug= (Dutch for "back"), or else to the
 * dashboard, which opens on finishing your card for as long as that is not done.
 */
const SignIn = () => {
	const router = useRouter();
	const [isLoading, setIsLoading] = useState(true);
	const [isSignedIn, setIsSignedIn] = useState(false);
	const [hasFailed, setHasFailed] = useState(false);
	const isOnIphone = useSyncExternalStore(subscribeToNothing, isIphoneApp, isNeverInTheBuild);
	// Makes sure the sync runs only once, even when both getSession and onAuthStateChange report the session.
	const hasStartedSync = useRef(false);

	useEffect(() => {
		// Copies the rank from Discord, then leaves this page. A failed sync does not stop you: you keep the
		// rank from your last sync, and the next sign-in tries again.
		const syncAndContinue = async (userId: string) => {
			if (hasStartedSync.current) {
				return;
			}
			hasStartedSync.current = true;
			setIsSignedIn(true);

			await syncDiscordRank();

			const returnPath =
				new URLSearchParams(window.location.search).get('terug') ??
				localStorage.getItem(DESTINATION_STORAGE_KEY);
			localStorage.removeItem(DESTINATION_STORAGE_KEY);

			const destination = getSafeDestination(returnPath);
			// Whoever came for an event or another page goes there first; their card waits on Start.
			const opensCard = destination === DASHBOARD_URL && await isCardUnfinished(userId);

			router.replace(opensCard ? FINISH_CARD_URL : destination);
		};

		getSession().then(({ data }) => {
			if (data.session) {
				syncAndContinue(data.session.user.id);
			} else {
				const query = new URLSearchParams(window.location.search);

				// Discord sends you back with ?error=… when you cancel or something goes wrong. A ?code= that is still there
				// was not traded for a session: the connection failed, or this is another browser than you began in.
				setHasFailed(query.has('error') || query.has('code'));
			}

			setIsLoading(false);
		});

		// Fires when the session changes, such as right after coming back from Discord.
		const { data: listener } = followSession((session) => {
			if (session) {
				syncAndContinue(session.user.id);
			}
		});

		return () => listener.subscription.unsubscribe();
	}, [router]);

	const handleSignIn = async () => {
		const returnPath = new URLSearchParams(window.location.search).get('terug');

		if (returnPath) {
			localStorage.setItem(DESTINATION_STORAGE_KEY, returnPath);
		} else {
			localStorage.removeItem(DESTINATION_STORAGE_KEY);
		}

		await signInWithDiscord(buildSiteUrl('/login/'));
	};

	return (
		<Section
			element="header"
			colorset="white"
			className="sign-in"
		>
			<div className="sign-in-stage">
				<SplashStage />
			</div>
			<Container>
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 6,
						}}
						className="sign-in-text"
					>
						<SectionHead
							label="Jouw DAC"
							title={isSignedIn ? 'Je wordt ingelogd…' : 'Log in en bekijk je kaart.'}
							intro="Je DAC-kaart, je gegevens en je status in de server, op één plek. Inloggen gaat met je Discord-account."
							level={1}
						/>

						{hasFailed && !isSignedIn && (
							<p className="body sign-in-error">Inloggen is niet gelukt. Probeer het nog een keer; kwam je terug in een andere browser, dan kan dat gewoon hier.</p>
						)}

						{isSignedIn && (
							<>
								<Progress ariaLabel="Inloggen" />
								<p className="body is-small sign-in-note">Discord heeft je doorgestuurd; je kaart wordt opgehaald.</p>
							</>
						)}

						{isOnIphone && !isSignedIn && (
							<Alert
								tone="neutral"
								icon="info"
								text="De app op je beginscherm deelt niets met Safari. Daarom log je hier één keer opnieuw in."
							/>
						)}

						{!isLoading && !isSignedIn && (
							<DiscordSignIn onSignIn={handleSignIn} />
						)}

						{IS_DEVELOPMENT && !isLoading && !isSignedIn && (
							<TestAccountSignIn />
						)}
					</Column>

					<Column
						span={{
							default: 12,
							desktop: 6,
						}}
					>
						<CardStage
							card={{
								rank: 'member',
								rankLabel: 'Lid',
								name: 'Jouw naam',
								handle: '@jouw.discord',
								favoriteAnime: 'Jouw favoriet',
								visits: 0,
								isEmpty: true,
							}}
						/>
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default SignIn;
