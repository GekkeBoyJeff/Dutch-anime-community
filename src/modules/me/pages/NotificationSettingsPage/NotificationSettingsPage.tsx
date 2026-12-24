'use client';

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { isClosedToViewer } from '@/lib/dashboardModules';
import { FORMS_URL, MAIL_URL } from '@/lib/urls/buildMessageUrls';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import Switch from '@/materials/forms/Switch/Switch';
import { pushChoicesQuery, pushDeviceQuery, tellPushResult, UNSUPPORTED_PUSH_TEXT, useSavePushChoice, useSubscribeToPush } from '@/modules/me/data/push';
import { getMeHeader } from '@/modules/me/lib/getMeHeader';
import type { Enums } from '@/types/database.types';

// One kind of notification in the list, with what it is about.
type KindRow = {
	kind: Enums<'notification_kind'>;
	label: string;
	description: string;
	// The page the notifications are about: only who may open it can get them, so only they see the switch. Defaults to
	// none: everyone gets them.
	url?: string;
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
	{
		kind: 'forms',
		label: 'Formulieren',
		description: 'Een nieuw formulier van de site',
		url: FORMS_URL,
	},
	{
		kind: 'mail',
		label: 'Mail',
		description: 'Nieuwe mail, ook antwoorden op een formulier',
		url: MAIL_URL,
	},
];

/**
 * NotificationSettingsPage is "Jij › Meldingen", at /dashboard/jij/meldingen/: which kinds of notification you get as a
 * push, each on or off, and whether the phone or browser you are using gets them, with the button that turns push on
 * for it. A push only reaches someone who put the dashboard on their phone as an app (a PWA). "Formulieren" and
 * "Mail" show only for whoever may open their page in "Berichten". Turning a kind on also turns push on for this
 * device when it gets none yet.
 */
const NotificationSettingsPage = () => {
	const dashboard = useDashboard();
	const choices = useQuery(pushChoicesQuery());
	const device = useQuery(pushDeviceQuery());
	const savePushChoice = useSavePushChoice();
	const subscribe = useSubscribeToPush(tellPushResult);
	const visibleKinds = KINDS.filter((item) => !item.url || !isClosedToViewer(dashboard, item.url));

	// Turning a kind on also turns push on for this device when it gets none yet, in the same click: only a click may ask
	// the browser for permission. The choice is saved however that ends.
	const handleCheckedChange = (kind: Enums<'notification_kind'>, checked: boolean) => {
		if (checked && device.data === 'unregistered' && !subscribe.isPending) {
			subscribe.mutate();
		}

		savePushChoice.mutate({
			kind,
			push: checked,
		});
	};

	return (
		<DashboardPage
			{...getMeHeader(dashboard.own)}
			query={choices}
			failedText="Je meldingen zijn niet geladen."
		>
			{(loaded) => (
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<Card>
							{visibleKinds.map((item) => (
								<Switch
									key={item.kind}
									label={item.label}
									description={item.description}
									checked={loaded[item.kind]}
									onCheckedChange={(checked) => handleCheckedChange(item.kind, checked)}
								/>
							))}
						</Card>
						<Hint
							icon="bell"
							text="Meldingen komen als push, als je het dashboard als app op je telefoon hebt gezet."
						/>
						<QueryContent
							query={device}
							failedText="Of dit apparaat meldingen krijgt, is niet geladen."
						>
							{(state) => (
								<>
									{state === 'registered' && (
										<Hint
											icon="check"
											text="Dit apparaat krijgt meldingen."
										/>
									)}
									{(state === 'unsupported' || state === 'home_screen') && (
										<Hint
											icon="smartphone"
											text={UNSUPPORTED_PUSH_TEXT}
										/>
									)}
									{state === 'unregistered' && (
										<Button
											variant="outline"
											icon="bell"
											value="Meldingen aanzetten op dit apparaat"
											isPending={subscribe.isPending}
											onClick={() => subscribe.mutate()}
										/>
									)}
								</>
							)}
						</QueryContent>
					</Column>
				</Columns>
			)}
		</DashboardPage>
	);
};

export default NotificationSettingsPage;
