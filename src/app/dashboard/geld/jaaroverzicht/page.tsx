'use client';

// 'use client' makes this page also run in the browser: it loads the events and the year there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { moneyEventsQuery } from '@/lib/loadMoney';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';

import { yearOverviewQuery } from './_data/loadYearOverview';
import YearOverview from './_parts/YearOverview';

import '../money.scss';
import './year-overview.scss';

// "Geld › Jaaroverzicht", at /dashboard/geld/jaaroverzicht/: the year on one A4. DAC is no foundation yet, so there is
// no annual account: costs per con, "Meetups" and "Algemeen", incomes per kind, and saldo on 1 January + received −
// paid = saldo now.

// The frame loads the events, which every year puts its costs per con by; the year under the switch loads itself
// (YearOverview), so a year that fails to load never takes the switch away. "Printen of pdf" opens the browser's print
// dialog with just the overview (PrintSheet).
const YearOverviewPage = () => {
	const events = useQuery(moneyEventsQuery());
	const thisYear = new Date().getFullYear();
	const [year, setYear] = useState(thisYear);
	// Starts loading the year together with the events, so YearOverview finds it in the cache instead of waiting for
	// them; "Printen of pdf" stays off until there is a year to print, so a year that failed never waits to print.
	const yearOverview = useQuery(yearOverviewQuery(year));
	const [isPrinting, setIsPrinting] = useState(false);

	// Kept the same between renders (useCallback): PrintSheet listens for the end of printing in an effect that
	// depends on it, and would add its listener again on every render otherwise.
	const handlePrinted = useCallback(() => setIsPrinting(false), []);

	return (
		<div className="year-overview">
			<DashboardPage
				actions={[
					{
						value: 'Printen of pdf',
						variant: 'outline',
						icon: 'download',
						iconPosition: 'end',
						disabled: yearOverview.data === undefined,
						onClick: () => setIsPrinting(true),
					},
				]}
				query={events}
				failedText="Het jaaroverzicht is niet geladen."
			>
				{(moneyEvents) => (
					<>
						<div className="money-filters">
							<SegmentedControl
								items={[thisYear, thisYear - 1].map((option) => ({
									value: String(option),
									label: String(option),
								}))}
								value={String(year)}
								ariaLabel="Jaar"
								onValueChange={(option) => setYear(Number(option))}
							/>
						</div>

						<YearOverview
							year={year}
							events={moneyEvents}
							isPrinting={isPrinting}
							onPrinted={handlePrinted}
						/>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default YearOverviewPage;
