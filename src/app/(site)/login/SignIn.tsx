'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import CardStage from '@/materials/components/CardStage/CardStage';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import Field from '@/materials/forms/Field/Field';
import Form from '@/materials/forms/Form/Form';
import type { FormValues } from '@/materials/forms/Form/Form';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The head of "Inloggen": what you get by signing in, the Discord button and what DAC asks for, and for whoever is not
// a member yet the way to the Discord server; beside it the empty member card that signing in fills. 'use client': this
// runs in the browser, because the session lives there; the site is a static export, so no server knows who is signed
// in.

// The DAC server on Discord, for whoever is not a member yet.
const DISCORD_URL = 'https://discord.gg/dutchanimecommunity';

// Where you go after signing in when no ?terug= is given.
const DEFAULT_DESTINATION = '/dashboard/';

// Remembers ?terug= while you are away at Discord: Discord sends you back to plain /login/, so the
// parameter would be lost otherwise. sessionStorage lasts as long as the tab.
const DESTINATION_STORAGE_KEY = 'dac-login-terug';

// Turns ?terug= into a path on this site, or the dashboard when it is missing or points elsewhere.
// Never pass an address from the URL on unchecked: /login/?terug=https://evil.example would otherwise
// send someone who just signed in to another site (an "open redirect").
const getSafeDestination = (terug: string | null): string => {
	if (!terug) {
		return DEFAULT_DESTINATION;
	}

	// Resolving against this site turns "//evil.example" and "https://…" into another origin, which is refused.
	const url = new URL(terug, window.location.origin);

	if (url.origin !== window.location.origin) {
		return DEFAULT_DESTINATION;
	}

	const path = `${url.pathname}${url.search}${url.hash}`;

	// A path such as "/.//evil.example" has this origin but normalises to "//evil.example", which the browser
	// reads as another site (a protocol-relative address). Only a path with exactly one leading slash is kept.
	if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
		return DEFAULT_DESTINATION;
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
const isNeverOnThisComputer = () => false;

// Signs in with the e-mail address and password of a test account (one per rank in the test project), so the
// dashboard can be tried as every rank without ten Discord accounts. The accounts and their password live only in the
// test project's database and in .env.local, never in this code: the repository is public. Only in `next dev` on
// localhost; the production build does not contain this at all.
const TestAccountSignIn = () => {
	const isLocal = useSyncExternalStore(subscribeToNothing, isOnThisComputer, isNeverOnThisComputer);
	const [hasFailed, setHasFailed] = useState(false);

	if (!isLocal) {
		return null;
	}

	// The login page's own listener notices the new session and continues from there.
	const handleSignIn = async (values: FormValues) => {
		const { error } = await getSupabase().auth.signInWithPassword({
			email: String(values.email),
			password: String(values.password),
		});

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

// Signing in is done entirely by Supabase Auth: it sends you to Discord, Discord sends you back here, and the Supabase
// client turns that into a session. Once there is a session, this page asks the Edge Function discord-sync to copy your
// rank from the DAC Discord server, and then sends you on: to the page in ?terug= (Dutch for "back"), or else to the
// dashboard.
const SignIn = () => {
	const router = useRouter();
	const [isLoading, setIsLoading] = useState(true);
	const [isSignedIn, setIsSignedIn] = useState(false);
	const [hasFailed, setHasFailed] = useState(false);
	// Makes sure the sync runs only once, even when both getSession and onAuthStateChange report the session.
	const hasStartedSync = useRef(false);

	useEffect(() => {
		const supabase = getSupabase();

		// Copies the rank from Discord, then leaves this page. A failed sync does not stop you: you keep the
		// rank from your last sync, and the next sign-in tries again.
		const syncAndContinue = async () => {
			if (hasStartedSync.current) {
				return;
			}
			hasStartedSync.current = true;
			setIsSignedIn(true);

			// invoke() sends the session token along, so the function knows who is asking.
			await supabase.functions.invoke('discord-sync');

			const terug =
				new URLSearchParams(window.location.search).get('terug') ??
				sessionStorage.getItem(DESTINATION_STORAGE_KEY);
			sessionStorage.removeItem(DESTINATION_STORAGE_KEY);

			router.replace(getSafeDestination(terug));
		};

		supabase.auth.getSession().then(({ data }) => {
			if (data.session) {
				syncAndContinue();
			}
			// Discord sends you back with ?error=… when you cancel or something goes wrong.
			setHasFailed(new URLSearchParams(window.location.search).has('error'));
			setIsLoading(false);
		});

		// Fires when the session changes, such as right after coming back from Discord.
		const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
			if (session) {
				syncAndContinue();
			}
		});

		return () => listener.subscription.unsubscribe();
	}, [router]);

	const handleSignIn = async () => {
		const terug = new URLSearchParams(window.location.search).get('terug');

		if (terug) {
			sessionStorage.setItem(DESTINATION_STORAGE_KEY, terug);
		}

		// The address of the site this build serves: http://localhost:3000 on this computer, the test site or the live
		// site after a deploy (.env.example). Supabase sends you back to that site's /login/ only when the address is
		// listed under its allowed redirect URLs (Authentication › URL Configuration, or config.toml locally); otherwise
		// it falls back to the project's Site URL.
		const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

		if (!siteUrl) {
			throw new Error('Set NEXT_PUBLIC_SITE_URL (see .env.example).');
		}

		await getSupabase().auth.signInWithOAuth({
			provider: 'discord',
			options: { redirectTo: new URL('/login/', siteUrl).href },
		});
	};

	return (
		<Section
			element="header"
			colorset="white"
			className="sign-in"
		>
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
							<p className="body sign-in-error">Inloggen is niet gelukt. Probeer het nog een keer.</p>
						)}

						{!isLoading && !isSignedIn && (
							<>
								<Button
									variant="discord"
									icon="discord"
									iconPosition="start"
									value="Inloggen met Discord"
									onClick={handleSignIn}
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
