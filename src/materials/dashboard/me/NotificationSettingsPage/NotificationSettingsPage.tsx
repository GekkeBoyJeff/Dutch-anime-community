'use client';

// NotificationSettingsPage is "Jij › Meldingen", at /dashboard/jij/meldingen/: which kinds of notification you get as a
// push, each on or off, and turning push on for the phone or browser you are using. A push only reaches someone who put
// the dashboard on their phone as an app (a PWA).

import { useQuery } from '@tanstack/react-query';

import { pushChoicesQuery, useSavePushChoice, useSubscribeToPush } from '@/data/me/push';
import { useDashboard } from '@/hooks/useDashboard';
import { isClosedToViewer } from '@/lib/dashboardModules';
import { getMeHeader } from '@/lib/me/getMeHeader';
import { FORMS_URL, MAIL_URL } from '@/lib/messages/buildMessageUrls';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import Switch from '@/materials/forms/Switch/Switch';
import type { Enums } from '@/types/database.types';

// One kind of notification in the list, with what it is about.
type KindRow = {
	kind: Enums<'notification_kind'>;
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
	{
		kind: 'mail',
		label: 'Mail',
		description: 'Nieuwe mail, ook antwoorden op een formulier',
	},
];

const NotificationSettingsPage = () => {
	const dashboard = useDashboard();
	const choices = useQuery(pushChoicesQuery());
	const savePushChoice = useSavePushChoice();
	const subscribe = useSubscribeToPush();
	// Only who may open "Berichten › Mail" or "Berichten › Formulieren" hears about new mail: that of their mailboxes, and
	// what a visitor writes back by mail to a form.
	const canReadMail = !isClosedToViewer(dashboard, MAIL_URL) || !isClosedToViewer(dashboard, FORMS_URL);
	const visibleKinds = KINDS.filter((item) => item.kind !== 'mail' || canReadMail);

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
									onCheckedChange={(checked) => savePushChoice.mutate({
										kind: item.kind,
										push: checked,
									})}
								/>
							))}
						</Card>
						<Hint
							icon="bell"
							text="Meldingen komen als push, als je het dashboard als app op je telefoon hebt gezet."
						/>
						<Button
							variant="outline"
							icon="bell"
							iconPosition="start"
							value="Meldingen aanzetten op dit apparaat"
							isPending={subscribe.isPending}
							onClick={() => subscribe.mutate()}
						/>
					</Column>
				</Columns>
			)}
		</DashboardPage>
	);
};

export default NotificationSettingsPage;
