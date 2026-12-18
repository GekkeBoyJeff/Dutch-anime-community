'use client';

// OwnBadgesPage is "Jij › Badges", at /dashboard/jij/badges/: a stamp for every con where your card was scanned at the
// DAC stand, by year with the newest year first, and the next con where you can get one, dashed in its year and as
// "Volgende kans" with the way to its page. Without a badge yet it says how you get one.

import { useQuery } from '@tanstack/react-query';

import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Stamp from '@/materials/components/Stamp/Stamp';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { OwnBadge, OwnBadges, OwnNextCon } from '@/modules/me/data/ownBadges';
import { ownBadgesQuery } from '@/modules/me/data/ownBadges';

// The header: "Badges", and once they have loaded how many cons since when ("3 cons, sinds december 2025"), or where
// the first badge is to be had.
const getOwnBadgesHeader = (badges: OwnBadges | undefined): DashboardPageHeader => {
	if (!badges) {
		return { title: 'Badges' };
	}

	const oldest = badges.items[0];

	if (!oldest) {
		return {
			title: 'Badges',
			facts: [{ text: 'Je eerste badge haal je bij de DAC-stand' }],
		};
	}

	const cons = badges.items.length === 1 ? '1 con' : `${badges.items.length} cons`;

	return {
		title: 'Badges',
		facts: [{ text: `${cons}, sinds ${formatDate(oldest.scannedOnDate, 'monthWithYear')}` }],
	};
};

// Every year with a badge or the next con, the newest first, with its badges (the oldest first, as the loader gives
// them) and the next con when it falls in that year. The next con has not ended, so its year is the newest.
const groupBadgesByYear = ({ items, next }: OwnBadges) => {
	const years = new Set(items.map((badge) => badge.year));

	if (next) {
		years.add(next.year);
	}

	const newestFirst = [...years].toSorted((first, second) => second.localeCompare(first));

	return newestFirst.map((year) => ({
		year,
		items: items.filter((badge) => badge.year === year),
		next: next?.year === year ? next : undefined,
	}));
};

type OwnNextConCardProps = {
	// The next con where the member can get a badge.
	next: OwnNextCon;
};

// "Volgende kans", a cream block: the next con, its days and its place, and at its foot the way to its page.
const OwnNextConCard = ({ next }: OwnNextConCardProps) => (
	<Card
		variant="filled"
		ariaLabel="Volgende kans"
		className="own-badges-next"
	>
		<p className="own-badges-next-label">Volgende kans</p>
		<Title
			text={next.eventName}
			size={4}
			element="p"
		/>
		<p className="body is-small own-badges-next-when">{`${next.days} · ${next.place}`}</p>
		<Button
			value="Naar het event"
			variant="outline"
			icon="arrow-right"
			iconPosition="end"
			url={buildEventPageUrl(next.eventId)}
			isWide
		/>
	</Card>
);

type OwnBadgeYearProps = {
	// The year: "2026".
	year: string;
	// The badges of that year, the oldest first.
	items: OwnBadge[];
	// The next con, when it falls in that year. Defaults to none.
	next?: OwnNextCon;
};

// One year: its number, with how to get a badge beside it when the next con falls in that year, and under it a stamp
// for every badge of it, four in a row, and the next con dashed after them.
const OwnBadgeYear = ({ year, items, next }: OwnBadgeYearProps) => (
	<div className="own-badges-year">
		<div className="own-badges-year-head">
			<Title
				text={year}
				size={4}
				element="h2"
			/>
			{next && <p className="body is-small own-badges-year-hint">Scan je kaart bij de DAC-stand</p>}
		</div>
		<Columns>
			{items.map((badge) => (
				<Column
					key={badge.eventId}
					span={3}
				>
					<Stamp
						value={badge.shortName}
						text={badge.edition}
						title={badge.name}
						sub={formatDate(badge.scannedOnDate, 'shortDay')}
						tone={badge.tone}
					/>
				</Column>
			))}
			{next && (
				<Column span={3}>
					<Stamp
						label="Volgende"
						value={next.shortName}
						text={next.firstDay}
						title={next.name}
						sub={next.days}
						isUpcoming
					/>
				</Column>
			)}
		</Columns>
	</div>
);

type OwnBadgesContentProps = {
	// The member's badges and the next con.
	badges: OwnBadges;
};

// The page once the badges have loaded: the years, or how you get your first badge, with the next chance beside them
// on a laptop and below them on a tablet and a phone.
const OwnBadgesContent = ({ badges }: OwnBadgesContentProps) => {
	const { items, next } = badges;

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: next ? 8 : 12,
				}}
			>
				{items.length === 0 ? (
					<Card
						variant="filled"
						ariaLabel="Nog geen badges"
					>
						{next && (
							<Stamp
								label="Volgende"
								value={next.shortName}
								text={next.firstDay}
								isUpcoming
							/>
						)}
						<EmptyState
							title="Nog geen badges"
							text="Op elke con waar je je kaart bij de DAC-stand laat scannen, krijg je een badge."
						/>
					</Card>
				) : (
					<Stack>
						{groupBadgesByYear(badges).map((badgeYear) => (
							<OwnBadgeYear
								key={badgeYear.year}
								year={badgeYear.year}
								items={badgeYear.items}
								next={badgeYear.next}
							/>
						))}
					</Stack>
				)}
			</Column>

			{next && (
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
					// Its own height beside the years; level with the card without badges, as the empty page shows it.
					className={items.length > 0 ? 'own-badges-next-column' : undefined}
				>
					<OwnNextConCard next={next} />
				</Column>
			)}
		</Columns>
	);
};

const OwnBadgesPage = () => {
	const badges = useQuery(ownBadgesQuery());

	return (
		<div className="own-badges">
			<DashboardPage
				{...getOwnBadgesHeader(badges.data)}
				query={badges}
				failedText="Je badges zijn niet geladen."
			>
				{(loaded) => <OwnBadgesContent badges={loaded} />}
			</DashboardPage>
		</div>
	);
};

export default OwnBadgesPage;
