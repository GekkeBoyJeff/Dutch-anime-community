'use client';

// 'use client' makes this page also run in the browser: it loads your card there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { getStandingTag } from '@/lib/getStanding';
import { loadOwnCard } from '@/lib/loadOwnCard';
import type { OwnCard } from '@/lib/loadOwnCard';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import CardPanel from '@/materials/components/CardPanel/CardPanel';
import FactList from '@/materials/components/FactList/FactList';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import WarnStatus from '@/materials/dashboard/WarnStatus/WarnStatus';

import MyEvents from './MyEvents';
import StandingHistory from './StandingHistory';

// "Jij › Overzicht", at /dashboard/jij/: your own member card in a CardPanel (its CardStage lets you tilt and turn it
// to the QR code that is scanned at the DAC stand), and your status: in order, or your warns and ban with why. The
// card comes from loadOwnCard(), which "Start" uses too.

// What the page has loaded: nothing yet, the card, or a failure.
type LoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| { status: 'ready'; own: OwnCard };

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
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<LoadState>({ status: 'loading' });

	const load = useCallback(() => {
		loadOwnCard()
			.then((own) => setState({
				status: 'ready',
				own,
			}))
			.catch(() => setState({ status: 'failed' }));
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const handleRetry = () => {
		setState({ status: 'loading' });
		load();
	};

	if (state.status === 'loading') {
		return null;
	}

	if (state.status === 'failed') {
		return (
			<InlineError
				text="Je kaart is niet geladen."
				onRetry={handleRetry}
			/>
		);
	}

	const { own } = state;
	const status = getStandingTag(own.standing, 'Alles in orde');
	const isFine = status.tone === 'good';

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title={own.name}
				avatar={{ src: own.avatarUrl }}
				facts={[
					{ text: own.handle },
					{ text: own.rankLabel },
				]}
			/>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
				>
					<CardPanel
						card={own.card}
						hasSideSwitch
					/>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<Card header={<p className="title is-h4">Status</p>}>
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
								yellow={own.standing.yellow}
								red={own.standing.red}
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
									value: own.memberSince,
								},
							]}
						/>
					</Card>
					{!isFine && (
						<Card header={<p className="title is-h4">Waarom</p>}>
							<StandingHistory
								items={[
									...(own.ban
										? [{
											kind: 'ban' as const,
											date: DAY_FORMAT.format(new Date(own.ban.since)),
											tag: 'Ban',
											title: own.ban.reason,
											meta: 'Wil je terug? Vraag het aan op de unban-server.',
										}]
										: []),
									...own.countingWarns.map((warn) => ({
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
		</>
	);
};

export default OwnOverviewPage;
