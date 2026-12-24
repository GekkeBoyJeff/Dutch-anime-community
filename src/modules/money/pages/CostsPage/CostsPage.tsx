'use client';

import { useQuery, usePrefetchQuery } from '@tanstack/react-query';
import { useState } from 'react';

import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import CostDrawer from '@/modules/money/components/CostDrawer/CostDrawer';
import CostsOfYear from '@/modules/money/components/CostsOfYear/CostsOfYear';
import { useRemoveCost, useSaveCost } from '@/modules/money/data/costs';
import type { CostRow } from '@/modules/money/data/costs';
import { costsOfYearQuery } from '@/modules/money/data/costsOfYear';
import { moneyEventsQuery } from '@/modules/money/data/moneyEvents';

/**
 * CostsPage is "Geld › Kosten", at /dashboard/geld/: where the money went this year, as bars per con, "Meetups" and
 * "Algemeen", the year in four numbers beside it, then every cost in a list. Only "Geld" opens it (the hoofd yakuza,
 * the Oyabun and the treasurer); the database gives the costs to nobody else. An open or approved claim shows in the
 * list but counts in no total until it is paid.
 *
 * The frame loads the events, which every year groups its costs by and the cost panel books on; the year, with its
 * switch, loads itself (CostsOfYear), so a year that fails to load never takes the switch away.
 */
const CostsPage = () => {
	const events = useQuery(moneyEventsQuery());
	const saveCost = useSaveCost();
	const removeCost = useRemoveCost();
	// Starts loading this year together with the events, so CostsOfYear finds it in the cache instead of waiting for
	// them.
	usePrefetchQuery(costsOfYearQuery(new Date().getFullYear()));
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();

	const handleClosePanel = () => setCostInPanel(undefined);

	return (
		<DashboardPage
			actions={[
				{
					value: 'Kosten toevoegen',
					icon: 'plus',
					onClick: () => setCostInPanel(null),
				},
			]}
			query={events}
			failedText="De kosten zijn niet geladen."
		>
			{(moneyEvents) => (
				<>
					<CostsOfYear
						events={moneyEvents}
						onSelectCost={setCostInPanel}
					/>

					{costInPanel !== undefined && (
						<CostDrawer
							key={costInPanel?.id ?? 'new'}
							open
							cost={costInPanel ?? undefined}
							events={moneyEvents}
							isSaving={saveCost.isPending}
							isRemoving={removeCost.isPending}
							onClose={handleClosePanel}
							onConfirm={(cost) => saveCost.mutate(cost, { onSuccess: handleClosePanel })}
							onRemove={(cost) => removeCost.mutate(cost, { onSuccess: handleClosePanel })}
						/>
					)}
				</>
			)}
		</DashboardPage>
	);
};

export default CostsPage;
