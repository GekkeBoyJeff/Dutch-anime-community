'use client';

import { useQuery } from '@tanstack/react-query';

import { combineQueries } from '@/data/combineQueries';
import { useDashboard } from '@/hooks/useDashboard';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { ownDetailsQuery } from '@/modules/me/data/ownDetails';
import { pushDeviceQuery } from '@/modules/me/data/push';

import FinishCardSteps from './FinishCardSteps';

/**
 * FinishCardPage is "Kaart afmaken", at /dashboard/jij/kaart-afmaken/: after their first sign-in a member finishes
 * their card in steps, one question at a time: their name, their photo, their favourite anime, for someone in the team
 * a few words about themselves, and whether they want notifications. The card on screen changes with every answer. The
 * step is in the address (?stap=), so the browser's back button goes to the step before; without one it opens where
 * they were. Every "Verder" saves its step, so whoever presses "Later" goes on from there another time, from Start.
 */
const FinishCardPage = () => {
	const { own } = useDashboard();
	const ownCard = useQuery(ownCardQuery(own));
	const details = useQuery(ownDetailsQuery(own.id));
	const device = useQuery(pushDeviceQuery());
	const loaded = combineQueries([ownCard, details, device], ownCard.data && details.data && device.data && {
		ownCard: ownCard.data,
		details: details.data,
		device: device.data,
	});

	return (
		<QueryContent
			query={loaded}
			failedText="Je kaart is niet geladen."
		>
			{(data) => data && <FinishCardSteps {...data} />}
		</QueryContent>
	);
};

export default FinishCardPage;
