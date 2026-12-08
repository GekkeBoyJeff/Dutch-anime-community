'use client';

// 'use client' makes this page also run in the browser: it loads your card there, with your session.

import { useQuery } from '@tanstack/react-query';

import { useDashboard } from '@/hooks/useDashboard';
import { getStandingTag } from '@/lib/getStanding';
import { ownCardQuery } from '@/lib/loadOwnCard';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import CardPanel from '@/materials/components/CardPanel/CardPanel';
import FactList from '@/materials/components/FactList/FactList';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import WarnStatus from '@/materials/dashboard/WarnStatus/WarnStatus';

import { getMeHeader } from './_parts/getMeHeader';
import MyEvents from './_parts/MyEvents';
import StandingHistory from './_parts/StandingHistory';

import './own-overview.scss';

// "Jij › Overzicht", at /dashboard/jij/: your own member card in a CardPanel (its CardStage lets you tilt and turn it
// to the QR code that is scanned at the DAC stand), and your status: in order, or your warns and ban with why. The
// card comes from loadOwnCard(), which "Start" uses too.

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
});

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});

const OwnOverviewPage = () => {
	const { own } = useDashboard();
	const card = useQuery(ownCardQuery(own));

	return (
		<div className="own-overview">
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
								{!isFine && (
									<Card title="Waarom">
										<StandingHistory
											items={[
												...(ownCard.ban
													? [{
														kind: 'ban' as const,
														date: DAY_FORMAT.format(new Date(ownCard.ban.since)),
														tag: 'Ban',
														title: ownCard.ban.reason,
														meta: 'Wil je terug? Vraag het aan op de unban-server.',
													}]
													: []),
												...ownCard.countingWarns.map((warn) => ({
													kind: warn.colour,
													date: DAY_FORMAT.format(new Date(warn.createdAt)),
													tag: warn.colour === 'yellow' ? 'Geel' : 'Rood',
													title: warn.reason,
													reason: warn.isCombined ? 'Je tweede gele warn; samen werden ze één rode.' : undefined,
													meta: `Telt tot ${MONTH_FORMAT.format(new Date(warn.countsUntil))}`,
												})),
											]}
										/>
										<p className="body is-small">Niet eens? Open een ticket in Discord.</p>
									</Card>
								)}
								<MyEvents />
							</Column>
						</Columns>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default OwnOverviewPage;
