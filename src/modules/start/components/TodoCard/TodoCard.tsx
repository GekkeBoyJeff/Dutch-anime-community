import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { buildCountTag } from '@/lib/buildCountTag';
import { formatDate } from '@/lib/formatDates';
import { buildPackingUrl } from '@/lib/urls/buildEventUrls';
import { buildOwnClaimUrl } from '@/lib/urls/buildOwnUrls';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { countOwnPacking } from '@/modules/events/lib/countOwnPacking';
import { CLAIM_STATUSES } from '@/modules/money/lib/claimStatuses';
import { paidClaimsQuery } from '@/modules/start/data/start';

export type TodoCardProps = {
	// The con of the member's next shift, for "Meenemen voor zaterdag". Defaults to none: no coming shift.
	edition?: LoadedConEdition;
};

/**
 * TodoCard is "Te doen" on "Start", as plain rows on a cream surface: before a con how many of the member's own things
 * to bring are packed, with how many are left, and each declaration the treasurer paid out lately. It loads the
 * declarations itself, from the member's claims, and stays away while they load and when there is nothing to do.
 */
const TodoCard = ({ edition }: TodoCardProps) => {
	const { own } = useDashboard();
	const paidClaims = useQuery(paidClaimsQuery(own.id));
	const packing = edition ? countOwnPacking(edition) : undefined;
	const firstDay = edition?.days[0];
	const hasPacking = edition !== undefined && firstDay !== undefined && packing !== undefined && packing.total > 0;

	return (
		<QueryContent
			query={paidClaims}
			failedText="Te doen is niet geladen."
		>
			{(claims) => (hasPacking || claims.length > 0) && (
				<Card
					variant="inset"
					title="Te doen"
				>
					<ul>
						{hasPacking && (
							<ListItem
								title={`Meenemen voor ${formatDate(firstDay.date, 'weekday')}`}
								sub={`${packing.packed} van ${packing.total} klaar`}
								tag={buildCountTag(packing.total - packing.packed)}
								url={buildPackingUrl(edition.loaded.event.id)}
								trailingIcon="chevron-right"
							/>
						)}
						{claims.map((claim) => (
							<ListItem
								key={claim.id}
								title="Declaratie"
								sub={`${claim.description} van ${formatDate(claim.receipt_date, 'shortDay')} is uitbetaald`}
								tag={{
									value: CLAIM_STATUSES.paid.label,
									tone: CLAIM_STATUSES.paid.tone,
								}}
								url={buildOwnClaimUrl(claim.id)}
								trailingIcon="chevron-right"
							/>
						))}
					</ul>
				</Card>
			)}
		</QueryContent>
	);
};

export default TodoCard;
