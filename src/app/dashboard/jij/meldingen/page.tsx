'use client';

// 'use client' makes this page also run in the browser: it loads and saves your choices there, with your session.

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { isClosedToViewer } from '@/lib/dashboardModules';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import Switch from '@/materials/forms/Switch/Switch';

import { getMeHeader } from '../_parts/getMeHeader';

import { pushChoicesQuery } from './_data/loadPushChoices';
import type { NotificationKind } from './_data/loadPushChoices';
import { useSavePushChoice } from './_data/useSavePushChoice';
import { useSubscribeToPush } from './_data/useSubscribeToPush';

// "Jij › Meldingen", at /dashboard/jij/meldingen/: which kinds of notification you get as a push, each on or off, and
// turning push on for the phone or browser you are using. A push only reaches someone who put the dashboard on their
// phone as an app (a PWA).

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
	{
		kind: 'mail',
		label: 'Mail',
		description: 'Nieuwe mail in je mailbox',
	},
];

// Where "Berichten › Mail" is: only who may open it hears about new mail.
const MAIL_URL = '/dashboard/berichten/mail/';

const PushChoicesPage = () => {
	const dashboard = useDashboard();
	const choices = useQuery(pushChoicesQuery());
	const savePushChoice = useSavePushChoice();
	const subscribe = useSubscribeToPush();
	const canUseMail = !isClosedToViewer(dashboard, MAIL_URL);
	const visibleKinds = KINDS.filter((item) => item.kind !== 'mail' || canUseMail);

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
							size="small"
							icon="bell"
							iconPosition="start"
							value="Meldingen aanzetten op dit apparaat"
							disabled={subscribe.isPending}
							onClick={() => subscribe.mutate()}
						/>
					</Column>
				</Columns>
			)}
		</DashboardPage>
	);
};

export default PushChoicesPage;
