'use client';

// 'use client' makes this page also run in the browser: it loads the events and the year's costs there, with your
// session.

import { useQuery, usePrefetchQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { CostRow } from '@/lib/loadMoney';
import { moneyEventsQuery } from '@/lib/loadMoney';
import CostDrawer from '@/materials/dashboard/CostDrawer/CostDrawer';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import { useRemoveCost } from '../_data/useRemoveCost';
import { useSaveCost } from '../_data/useSaveCost';

import { costsOfYearQuery } from './_data/loadCostsOfYear';
import CostsOfYear from './_parts/CostsOfYear';

import './money.scss';
import './costs.scss';

// "Geld › Kosten", at /dashboard/geld/: where the money went this year, as bars per con, "Meetups" and "Algemeen", the
// year in four numbers beside it, then every cost in a list. Only "Geld" opens it (the hoofd yakuza, the Oyabun and the
// treasurer); the database gives the costs to nobody else.

// The frame loads the events, which every year groups its costs by and the cost panel books on; the year, with its
// switch, loads itself (CostsOfYear), so a year that fails to load never takes the switch away.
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
		<div className="costs">
			<DashboardPage
				actions={[
					{
						value: 'Kosten toevoegen',
						icon: 'plus',
						iconPosition: 'end',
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
								isPending={saveCost.isPending || removeCost.isPending}
								onClose={handleClosePanel}
								onConfirm={(cost) => saveCost.mutate(cost, { onSuccess: handleClosePanel })}
								onRemove={(cost) => removeCost.mutate(cost, { onSuccess: handleClosePanel })}
							/>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default CostsPage;
