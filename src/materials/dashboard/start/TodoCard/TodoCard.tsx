// TodoCard is "Te doen" on "Start": before a con how many of the member's own things to bring are packed, and each
// declaration the treasurer paid out lately. It loads the declarations itself, from the member's claims, and stays away
// while they load and when there is nothing to do.

import { useQuery } from '@tanstack/react-query';

import type { LoadedConEdition } from '@/data/events/conEdition';
import { paidClaimsQuery } from '@/data/start/start';
import { useDashboard } from '@/hooks/useDashboard';
import { buildPackingUrl } from '@/lib/events/buildEventUrls';
import { countOwnPacking } from '@/lib/events/countOwnPacking';
import { formatDate, formatWeekday } from '@/lib/formatDates';
import { buildOwnClaimUrl } from '@/lib/me/buildOwnUrls';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Card from '@/materials/components/Card/Card';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';

export type TodoCardProps = {
	// The con of the member's next shift, for "Meenemen voor zaterdag". Defaults to none: no coming shift.
	edition?: LoadedConEdition;
};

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
				<Card title="Te doen">
					{hasPacking && (
						<ListItem
							title={`Meenemen voor ${formatWeekday(firstDay).toLowerCase()}`}
							sub={`${packing.packed} van ${packing.total} klaar`}
							icon="list"
							url={buildPackingUrl(edition.loaded.event.id)}
							trailingIcon="arrow-right"
						/>
					)}
					{claims.map((claim) => (
						<ListItem
							key={claim.id}
							title="Declaratie"
							sub={`${claim.description} van ${formatDate(claim.receipt_date, 'shortDay')} is uitbetaald`}
							icon="file"
							url={buildOwnClaimUrl(claim.id)}
							trailingIcon="arrow-right"
						/>
					))}
				</Card>
			)}
		</QueryContent>
	);
};

export default TodoCard;
