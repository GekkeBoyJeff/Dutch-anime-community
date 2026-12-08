'use client';

// 'use client' makes this page also run in the browser: it loads the events and the year's costs there, with your
// session.

import { useQuery, usePrefetchQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import type { CostRow } from '@/lib/loadMoney';
import { moneyEventsQuery } from '@/lib/loadMoney';
import { removeCost, saveCost } from '@/lib/saveCost';
import { notify } from '@/materials/components/Notification/Notification';
import CostDrawer from '@/materials/dashboard/CostDrawer/CostDrawer';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import { costsOfYearQuery } from './_data/loadCostsOfYear';
import { loadMailAttachment } from './_data/loadMailAttachment';
import CostsOfYear from './_parts/CostsOfYear';

import './money.scss';
import './costs.scss';

// "Geld › Kosten", at /dashboard/geld/: where the money went this year, as bars per con, "Meetups" and "Algemeen", the
// year in four numbers beside it, then every cost in a list. Only "Geld" opens it (the hoofd yakuza, the Oyabun and the
// treasurer); the database gives the costs to nobody else.

// The frame loads the events, which every year groups its costs by and the cost panel books on; the year, with its
// switch, loads itself (CostsOfYear), so a year that fails to load never takes the switch away.
const CostsPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const queryClient = useQueryClient();
	const events = useQuery(moneyEventsQuery());
	// Starts loading this year together with the events, so CostsOfYear finds it in the cache instead of waiting for
	// them.
	usePrefetchQuery(costsOfYearQuery(new Date().getFullYear()));
	// The cost in the panel: a new one (null), one to change, or none (undefined: closed).
	const [costInPanel, setCostInPanel] = useState<CostRow | null>();
	// The invoice a new cost starts with, from a mail.
	const [mailInvoice, setMailInvoice] = useState<File>();
	// The mail attachment this page already took up. In development React runs every effect twice (Strict Mode), and
	// the address still has ?bijlage= the second time; this keeps it to one load and one message.
	const takenAttachmentId = useRef<number>(undefined);

	// "Berichten › Mail" opens this page with ?bijlage=<attachment id>: the panel opens with that invoice in it. When
	// the invoice cannot be loaded the panel opens all the same, empty, and a message says to add the file yourself. The
	// address loses ?bijlage= at once, so going back or reloading does not open it again. Read once from the address
	// instead of with useSearchParams, so the page needs no Suspense boundary for it.
	useEffect(() => {
		const attachmentId = Number(new URLSearchParams(window.location.search).get('bijlage'));

		if (!attachmentId || takenAttachmentId.current === attachmentId) {
			return;
		}

		takenAttachmentId.current = attachmentId;
		router.replace(pathname);
		loadMailAttachment(attachmentId)
			.then(setMailInvoice)
			.catch(() => notify({
				type: 'error',
				title: 'De factuur uit de mail is niet geladen. Voeg hem zelf toe.',
			}))
			.finally(() => setCostInPanel(null));
	}, [router, pathname]);

	// The panel saves the cost itself (saveCost) and says so in a toast; the page closes it and loads Geld again.
	const handleSaved = () => {
		setCostInPanel(undefined);
		setMailInvoice(undefined);
		queryClient.invalidateQueries({ queryKey: ['money'] });
	};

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
								file={costInPanel === null ? mailInvoice : undefined}
								onSave={saveCost}
								onRemove={removeCost}
								onClose={() => {
									setCostInPanel(undefined);
									setMailInvoice(undefined);
								}}
								onSaved={handleSaved}
							/>
						)}
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default CostsPage;
