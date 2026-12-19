'use client';

// OwnOverviewPage is "Jij › Overzicht", at /dashboard/jij/: your supporter tier beside your badges (which BadgeStamps
// loads itself), and under "Account" your details with "Bewerken" beside the rows for whether pushes come, downloading
// your data, signing out and deleting your account. With a warn or a ban, your status and why stand on top. Your name
// stands large on the page colour above the page, with "Kaart tonen" under it, which opens your card on the full
// screen, as the card button does. The card comes from loadOwnCard(), which "Start" uses too.

import { useQuery } from '@tanstack/react-query';

import { signOutEverywhere } from '@/data/session';
import type { OwnMember } from '@/data/viewer';
import { useDashboard } from '@/hooks/useDashboard';
import { formatDate } from '@/lib/formatDates';
import { NOTIFICATION_SETTINGS_URL, OWN_DETAILS_URL } from '@/lib/urls/buildOwnUrls';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import BadgeStamps from '@/modules/me/components/BadgeStamps/BadgeStamps';
import DeleteAccount from '@/modules/me/components/DeleteAccount/DeleteAccount';
import DownloadOwnData from '@/modules/me/components/DownloadOwnData/DownloadOwnData';
import OwnStatus from '@/modules/me/components/OwnStatus/OwnStatus';
import SupporterTier from '@/modules/me/components/SupporterTier/SupporterTier';
import type { OwnCard } from '@/modules/me/data/ownCard';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import { CARD_PHOTOS } from '@/modules/me/lib/cardPhotos';
import { getMeHeader } from '@/modules/me/lib/getMeHeader';
import { getStandingTag } from '@/modules/members/lib/getStanding';

// How long someone counts as new: "Lid sinds deze week".
const NEW_MEMBER_MS = 7 * 24 * 60 * 60 * 1000;

// The header: Jij's own name on the page colour above the page, with under it since when you are a member ("Lid sinds
// 2024", or "Lid sinds deze week" in your first seven days) before your Discord name, and "Kaart tonen".
const getOwnOverviewHeader = (own: OwnMember, openCard: () => void, now: Date): DashboardPageHeader => {
	const isNew = now.getTime() - new Date(own.joinedAt).getTime() < NEW_MEMBER_MS;
	const since = isNew ? 'deze week' : formatDate(own.joinedAt, 'year');

	return {
		...getMeHeader(own),
		variant: 'hero',
		facts: [
			{ text: `Lid sinds ${since}` },
			{ text: own.handle },
		],
		actions: [
			{
				value: 'Kaart tonen',
				variant: 'tertiary',
				icon: 'qr-code',
				onClick: openCard,
			},
		],
	};
};

type OwnReasonsCardProps = {
	// The member's card, with the ban and the warns that count now.
	ownCard: OwnCard;
};

// The card "Waarom": the ban and each warn that counts, and where to go when you do not agree.
const OwnReasonsCard = ({ ownCard }: OwnReasonsCardProps) => (
	<Card title="Waarom">
		<ol>
			{ownCard.ban && (
				<TimelineItem
					icon="ban"
					tone="red"
					title={`Ban · ${ownCard.ban.reason}`}
					sub={formatDate(ownCard.ban.since, 'shortDayWithYear')}
					text="Wil je terug? Vraag het aan op de unban-server."
				/>
			)}
			{ownCard.countingWarns.map((warn) => (
				<TimelineItem
					key={warn.createdAt}
					icon="flag"
					tone={warn.colour}
					title={`${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${warn.reason}`}
					sub={`${formatDate(warn.createdAt, 'shortDayWithYear')} · telt tot ${formatDate(warn.countsUntil, 'monthWithYear')}`}
					text={warn.isCombined ? 'Je tweede gele warn; samen werden ze één rode.' : undefined}
				/>
			))}
		</ol>
		<p className="body is-small">Niet eens? Open een ticket in Discord.</p>
	</Card>
);

type OwnProfileCardProps = {
	// The member's card, with their name, Discord name, rank, photo choice and favourite anime.
	ownCard: OwnCard;
};

// Your name and Discord name with "Bewerken" to "Jij › Gegevens", and what Discord and your choices say about you.
const OwnProfileCard = ({ ownCard }: OwnProfileCardProps) => (
	<Card
		variant="inset"
		ariaLabel={ownCard.name}
		className="own-overview-profile"
	>
		<div className="own-overview-person">
			<div className="own-overview-name">
				<Title
					text={ownCard.name}
					size={4}
					element="p"
				/>
				<p className="body is-small own-overview-handle">{`${ownCard.discordHandle} · ${ownCard.card.rankLabel}`}</p>
			</div>
			<Button
				value="Bewerken"
				variant="outline"
				size="small"
				url={OWN_DETAILS_URL}
			/>
		</div>
		<FactList
			variant="grid"
			items={[
				{
					label: 'Lid sinds',
					value: ownCard.memberSince,
				},
				{
					label: 'Foto op je kaart',
					value: CARD_PHOTOS.find((photo) => photo.value === ownCard.cardPhoto)?.label ?? '',
				},
				...(ownCard.card.favoriteAnime
					? [{
						label: 'Favoriete anime',
						value: ownCard.card.favoriteAnime,
					}]
					: []),
				{
					label: 'Rang',
					value: ownCard.card.rankLabel,
				},
			]}
		/>
		<Hint text="Naam, Discord-naam en rang komen uit Discord." />
	</Card>
);

// The rows for your notifications, your data, signing out and deleting your account, as one list with a line between
// the rows.
const OwnSettingsCard = () => {
	// Whether this browser lets the dashboard send pushes; whether this device's subscription is stored is not checked.
	const isPushOn = 'Notification' in window && Notification.permission === 'granted';

	// Ends every session of the account; the dashboard's layout follows the sign-out to the login page.
	const handleSignOut = () => signOutEverywhere();

	return (
		<Card
			variant="inset"
			ariaLabel="Instellingen"
		>
			<ul>
				<ListItem
					icon="bell"
					title="Meldingen"
					value={isPushOn ? 'Push aan' : 'Push uit'}
					trailingIcon="chevron-right"
					url={NOTIFICATION_SETTINGS_URL}
				/>
				<DownloadOwnData title="Download je gegevens" />
				<ListItem
					icon="logout"
					title="Uitloggen"
					onClick={handleSignOut}
				/>
				<DeleteAccount title="Account verwijderen" />
			</ul>
		</Card>
	);
};

type OwnAccountProps = {
	// The member's card, with their name, Discord name, rank, photo choice and favourite anime.
	ownCard: OwnCard;
};

// "Account": your details, and beside them on a laptop (under them on a tablet and a phone) your settings.
const OwnAccount = ({ ownCard }: OwnAccountProps) => (
	<section className="own-overview-account">
		<Title
			text="Account"
			size={4}
			element="h2"
		/>
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
			>
				<OwnProfileCard ownCard={ownCard} />
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
			>
				<OwnSettingsCard />
			</Column>
		</Columns>
	</section>
);

const OwnOverviewPage = () => {
	const { own, openCard } = useDashboard();
	const card = useQuery(ownCardQuery(own));

	return (
		<div className="own-overview">
			<DashboardPage
				{...getOwnOverviewHeader(own, openCard, new Date())}
				query={card}
				failedText="Je kaart is niet geladen."
			>
				{(ownCard) => {
					const isFine = getStandingTag(ownCard.standing, 'Alles in orde').tone === 'good';

					return (
						<>
							<Columns>
								{!isFine && (
									<>
										<Column
											span={{
												default: 12,
												desktop: 4,
											}}
										>
											<OwnStatus />
										</Column>
										<Column
											span={{
												default: 12,
												desktop: 8,
											}}
										>
											<OwnReasonsCard ownCard={ownCard} />
										</Column>
									</>
								)}
								<Column
									span={{
										default: 12,
										desktop: 4,
									}}
								>
									<SupporterTier support={ownCard.support} />
								</Column>
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<BadgeStamps />
								</Column>
							</Columns>
							<OwnAccount ownCard={ownCard} />
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default OwnOverviewPage;
