'use client';

// 'use client' makes this page also run in the browser: it loads and saves your choices there, with your session.

import { useCallback, useEffect, useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import type { NotificationItem } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Switch from '@/materials/forms/Switch/Switch';
import type { Database } from '@/types/database.types';

import JijHeader from '../JijHeader';

import { subscribeToPush } from './subscribeToPush';
import type { PushSubscribeResult } from './subscribeToPush';

// "Jij › Meldingen", at /dashboard/jij/meldingen/: which kinds of notification you get as a push, each on or off, and
// turning push on for the phone or browser you are using. A push only reaches someone who put the dashboard on their
// phone as an app (a PWA).

// The choices live in notification_preferences, where RLS lets a member read and change only their own rows; no row
// for a kind means push is on.

type NotificationKind = Database['public']['Enums']['notification_kind'];

// One kind of notification in the list, with what it is about.
type KindRow = {
	kind: NotificationKind;
	label: string;
	description: string;
};

// The kinds of notification, in the order of the list.
const KINDS: KindRow[] = [
	{
		kind: 'events',
		label: 'Evenementen',
		description: 'Nieuwe meetups en cons',
	},
	{
		kind: 'reminders',
		label: 'Herinneringen',
		description: 'De dag voor een evenement',
	},
	{
		kind: 'waitlist',
		label: 'Wachtlijst',
		description: 'Als er een plek vrijkomt',
	},
	{
		kind: 'surveys',
		label: 'Enquêtes',
		description: 'Als er een is voor jou',
	},
];

// What the toast says after trying to turn push on for this device.
const PUSH_RESULTS: Record<PushSubscribeResult, NotificationItem> = {
	subscribed: { title: 'Meldingen staan aan op dit apparaat.' },
	denied: {
		type: 'error',
		title: 'Je browser houdt meldingen tegen. Zet ze aan in de instellingen van je browser.',
	},
	unsupported: {
		type: 'error',
		title: 'Dit apparaat krijgt geen meldingen. Zet het dashboard eerst als app op je telefoon.',
	},
	not_configured: {
		type: 'error',
		title: 'Meldingen zijn nog niet ingesteld voor het dashboard.',
	},
};

// What the page has loaded: nothing yet, the push choice per kind, or a failure.
type LoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| { status: 'ready'; choices: Record<NotificationKind, boolean> };

// Loads the signed-in member's push choice per kind; RLS returns only their own rows. A kind without a row is on.
const loadPushChoices = async (): Promise<Record<NotificationKind, boolean>> => {
	const { data, error } = await getSupabase().from('notification_preferences').select('kind, push');

	if (error) {
		throw error;
	}

	const choices: Record<NotificationKind, boolean> = {
		events: true,
		reminders: true,
		waitlist: true,
		surveys: true,
		// Your own expense claims (rejected, paid) have no switch here: they answer something you did yourself.
		expense_claims: true,
		// A warn has no switch either: it is something the member must hear about.
		moderation: true,
		// Nor a new internal role from "Beheer": it changes what you may do in the dashboard.
		internal_roles: true,
		// Nor a page sent for approval, approved or sent back: it answers something you sent or must decide.
		content: true,
	};

	for (const preference of data) {
		choices[preference.kind] = preference.push;
	}

	return choices;
};

// Stores one choice. There is no upsert: a member may only update the `push` column, and an upsert would also write
// `kind`. So the row is updated, and added when it was not there yet.
const savePushChoice = async (kind: NotificationKind, push: boolean) => {
	const supabase = getSupabase();
	const { data, error } = await supabase
		.from('notification_preferences')
		.update({ push })
		.eq('kind', kind)
		.select('kind');

	if (error) {
		throw error;
	}

	if (data.length > 0) {
		return;
	}

	const { error: insertError } = await supabase
		.from('notification_preferences')
		.insert({
			kind,
			push,
		});

	if (insertError) {
		throw insertError;
	}
};

const NotificationsPage = () => {
	const [state, setState] = useState<LoadState>({ status: 'loading' });
	const [isSubscribing, setIsSubscribing] = useState(false);

	const load = useCallback(() => {
		loadPushChoices()
			.then((choices) => setState({
				status: 'ready',
				choices,
			}))
			.catch(() => setState({ status: 'failed' }));
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const handleRetry = () => {
		setState({ status: 'loading' });
		load();
	};

	if (state.status === 'loading') {
		return <JijHeader />;
	}

	if (state.status === 'failed') {
		return (
			<>
				<JijHeader />
				<InlineError
					text="Je meldingen zijn niet geladen."
					onRetry={handleRetry}
				/>
			</>
		);
	}

	const { choices } = state;

	// The switch moves at once; when saving fails it goes back and a toast says so.
	const handlePushChange = async (kind: NotificationKind, push: boolean) => {
		// Through the previous state, so two switches flipped quickly do not undo each other.
		const showPush = (value: boolean) => setState((previous) => {
			if (previous.status !== 'ready') {
				return previous;
			}

			return {
				status: 'ready',
				choices: {
					...previous.choices,
					[kind]: value,
				},
			};
		});

		showPush(push);

		try {
			await savePushChoice(kind, push);
		} catch {
			showPush(!push);
			notify({
				type: 'error',
				title: 'Je keuze is niet opgeslagen. Probeer het nog eens.',
			});
		}
	};

	// Browsers only ask for permission after a click, so this runs from the button.
	const handleSubscribe = async () => {
		setIsSubscribing(true);

		try {
			notify(PUSH_RESULTS[await subscribeToPush()]);
		} catch {
			notify({
				type: 'error',
				title: 'Meldingen aanzetten is niet gelukt. Probeer het nog eens.',
			});
		}

		setIsSubscribing(false);
	};

	return (
		<>
			<JijHeader />
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<Card>
						{KINDS.map((item) => (
							<Switch
								key={item.kind}
								label={item.label}
								description={item.description}
								checked={choices[item.kind]}
								onCheckedChange={(checked) => handlePushChange(item.kind, checked)}
							/>
						))}
					</Card>
					<Hint
						icon="bell"
						text="Meldingen komen als push, als je het dashboard als app op je telefoon hebt gezet."
					/>
					<Button
						variant="outline"
						size="small"
						icon="bell"
						iconPosition="start"
						value="Meldingen aanzetten op dit apparaat"
						disabled={isSubscribing}
						onClick={handleSubscribe}
					/>
				</Column>
			</Columns>
		</>
	);
};

export default NotificationsPage;
