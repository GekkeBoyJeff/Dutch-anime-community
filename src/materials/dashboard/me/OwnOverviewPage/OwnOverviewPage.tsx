'use client';

// OwnOverviewPage is "Jij › Overzicht", at /dashboard/jij/: your own member card in a CardPanel (its CardStage lets you
// tilt and turn it to the QR code that is scanned at the DAC stand), your status (in order, or your warns and ban with
// why), your badges (which BadgeStamps loads itself) and the coming events you signed up for ("Je evenementen", which
// OwnEvents loads itself). The card comes from loadOwnCard(), which "Start" uses too.

import { useQuery } from '@tanstack/react-query';

import { ownCardQuery } from '@/data/me/ownCard';
import type { OwnCard } from '@/data/me/ownCard';
import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { getMeHeader } from '@/lib/me/getMeHeader';
import { getStandingTag } from '@/lib/members/getStanding';
import type { StandingTag } from '@/lib/members/getStanding';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import CardPanel from '@/materials/components/CardPanel/CardPanel';
import FactList from '@/materials/components/FactList/FactList';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import BadgeStamps from '@/materials/dashboard/me/BadgeStamps/BadgeStamps';
import OwnEvents from '@/materials/dashboard/me/OwnEvents/OwnEvents';
import StandingHistory from '@/materials/dashboard/me/StandingHistory/StandingHistory';
import WarnStatus from '@/materials/dashboard/WarnStatus/WarnStatus';

type OwnStatusCardProps = {
	// The member's card, with their warns that count and since when they are a member.
	ownCard: OwnCard;
	// Where they stand, as a tag: "Alles in orde", or their warns or ban.
	status: StandingTag;
};

// The card "Status": "Alles in orde", or the warns that count with the rule, and since when they are a member.
const OwnStatusCard = ({
	ownCard,
	status,
}: OwnStatusCardProps) => {
	const isFine = status.tone === 'good';

	return (
		<Card title="Status">
			{isFine && (
				<Tag
					value={status.value}
					tone={status.tone}
					isPill
				/>
			)}
			{!isFine && (
				<WarnStatus
					status={status.value}
					tone={status.tone}
					yellow={ownCard.standing.yellow}
					red={ownCard.standing.red}
				/>
			)}
			<FactList
				items={[
					...(isFine
						? [{
							label: 'Warns',
							value: 'Geen',
						}]
						: []),
					{
						label: 'Lid sinds',
						value: ownCard.memberSince,
					},
				]}
			/>
		</Card>
	);
};

type OwnReasonsCardProps = {
	// The member's card, with the ban and the warns that count now.
	ownCard: OwnCard;
};

// The card "Waarom": the ban and each warn that counts, and where to go when you do not agree.
const OwnReasonsCard = ({ ownCard }: OwnReasonsCardProps) => (
	<Card title="Waarom">
		<StandingHistory
			items={[
				...(ownCard.ban
					? [{
						kind: 'ban' as const,
						date: formatDate(ownCard.ban.since, 'shortDayWithYear'),
						title: ownCard.ban.reason,
						meta: 'Wil je terug? Vraag het aan op de unban-server.',
					}]
					: []),
				...ownCard.countingWarns.map((warn) => ({
					kind: warn.colour,
					date: formatDate(warn.createdAt, 'shortDayWithYear'),
					title: warn.reason,
					text: warn.isCombined ? 'Je tweede gele warn; samen werden ze één rode.' : undefined,
					meta: `Telt tot ${formatDate(warn.countsUntil, 'monthWithYear')}`,
				})),
			]}
		/>
		<p className="body is-small">Niet eens? Open een ticket in Discord.</p>
	</Card>
);

const OwnOverviewPage = () => {
	const { own } = useDashboard();
	const card = useQuery(ownCardQuery(own));

	return (
		<DashboardPage
			{...getMeHeader(own)}
			query={card}
			failedText="Je kaart is niet geladen."
		>
			{(ownCard) => {
				const status = getStandingTag(ownCard.standing, 'Alles in orde');
				const isFine = status.tone === 'good';

				return (
					<Columns>
						<Column
							span={{
								default: 12,
								desktop: 5,
							}}
						>
							<CardPanel
								card={ownCard.card}
								hasSideSwitch
							/>
						</Column>
						<Column
							span={{
								default: 12,
								desktop: 7,
							}}
						>
							<Stack>
								<OwnStatusCard
									ownCard={ownCard}
									status={status}
								/>
								{!isFine && <OwnReasonsCard ownCard={ownCard} />}
								<BadgeStamps />
								<OwnEvents />
							</Stack>
						</Column>
					</Columns>
				);
			}}
		</DashboardPage>
	);
};

export default OwnOverviewPage;
