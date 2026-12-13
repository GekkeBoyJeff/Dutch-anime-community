'use client';

// OwnSupportPage is "Jij › Supporter", at /dashboard/jij/supporter/: your supporter tier, since when you give on Ko-fi
// and how much in all, or "Steun DAC" without a tier; what each tier gets, side by side from the tablet up and one tier
// at a time on a phone; the switch for your name on the Thank you wall once you gave; and the button to Ko-fi. It reads
// the same card as Jij, Start and the card button (ownCardQuery), which holds what my_support() says about you.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { ownCardQuery, useSaveThankYouWall } from '@/data/me/ownCard';
import type { OwnCard, OwnSupport } from '@/data/me/ownCard';
import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { KOFI_URL, SUPPORTER_PERKS, SUPPORTER_TIERS } from '@/lib/money/supporterTiers';
import type { SupporterPerk } from '@/lib/money/supporterTiers';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Switch from '@/materials/forms/Switch/Switch';
import type { Enums } from '@/types/database.types';

// The header: "Supporter" for who has a tier, and "Supporter worden" under the crumb "Steun DAC" for who has none.
// While the card loads it says "Supporter".
const getOwnSupportHeader = (ownCard: OwnCard | undefined): DashboardPageHeader => {
	if (!ownCard || ownCard.support.tier) {
		return { title: 'Supporter' };
	}

	return {
		title: 'Supporter worden',
		crumb: 'Steun DAC',
	};
};

type OwnSupportSummaryProps = {
	// What the member gave on Ko-fi.
	support: OwnSupport;
};

// The block on top: your tier, since when you give and how much in all; without a tier "Steun DAC" and why, with
// Amelia beside it on a desktop.
const OwnSupportSummary = ({ support }: OwnSupportSummaryProps) => {
	const ownTier = SUPPORTER_TIERS.find((tier) => tier.id === support.tier);

	if (!ownTier || !support.since) {
		return (
			<Card>
				<div className="own-support-summary">
					<div className="own-support-summary-text">
						<Title
							value="Steun DAC"
							size={2}
							element="p"
						/>
						<p className="body">Met een donatie via Ko-fi houd je DAC draaiende. Je krijgt er iets voor terug in de server.</p>
					</div>
					<Media
						variant="plain"
						src="/media/amelia-zwaait.webp"
						alt=""
						size={128}
						ratio="1by1"
						mode="fit"
					/>
				</div>
			</Card>
		);
	}

	const month = formatDate(support.since, 'monthWithYear');

	return (
		<Card>
			<div className="own-support-summary">
				<div className="own-support-summary-text">
					<Title
						value={ownTier.name}
						size={2}
						element="p"
					/>
					<p className="body">{`Je steunt DAC sinds ${month} via Ko-fi, samen ${formatEuros(support.totalCents)}.`}</p>
				</div>
			</div>
		</Card>
	);
};

// A tier's column in "Wat je krijgt": the member's own is marked, and below the tablet width only the picked one shows.
const getTierColumnClasses = (
	tier: Enums<'supporter_tier'>,
	ownTier: Enums<'supporter_tier'> | undefined,
	pickedTier: Enums<'supporter_tier'>,
) => classNames(
	'own-support-perks-tier',
	tier === ownTier && 'is-own',
	tier !== pickedTier && 'is-hidden',
);

type SupporterPerkRowProps = {
	// The line, with the lowest tier that gets it.
	perk: SupporterPerk;
	// The member's tier, whose column is marked. Defaults to none: no column is theirs.
	ownTier?: Enums<'supporter_tier'>;
	// The tier a phone shows.
	pickedTier: Enums<'supporter_tier'>;
	// Whether the member's name is on the Thank you wall.
	isOnThankYouWall: boolean;
	// Shows a switch on the line of the Thank you wall instead of only its text.
	canChangeThankYouWall: boolean;
	// Saves the switch of the Thank you wall.
	onThankYouWallChange: (isOn: boolean) => void;
};

// One line of "Wat je krijgt": the perk, then per tier a check, or from which tier it comes (on a phone).
const SupporterPerkRow = ({
	perk,
	ownTier,
	pickedTier,
	isOnThankYouWall,
	canChangeThankYouWall,
	onThankYouWallChange,
}: SupporterPerkRowProps) => (
	<tr className="own-support-perks-row">
		<th
			scope="row"
			className="own-support-perks-perk"
		>
			{perk.isThankYouWall && canChangeThankYouWall ? (
				<Switch
					label={perk.text}
					checked={isOnThankYouWall}
					onCheckedChange={onThankYouWallChange}
				/>
			) : perk.text}
		</th>
		{SUPPORTER_TIERS.map((tier) => (
			<td
				key={tier.id}
				className={getTierColumnClasses(tier.id, ownTier, pickedTier)}
			>
				{tier.fromCents >= perk.fromTier.fromCents && (
					<>
						<Icon name="check" />
						<VisuallyHidden value="Inbegrepen" />
					</>
				)}
				{tier.fromCents < perk.fromTier.fromCents && (
					<span className="own-support-perks-from">{`Vanaf ${perk.fromTier.name}`}</span>
				)}
			</td>
		))}
	</tr>
);

type SupporterPerksProps = {
	// The member's tier, whose column says "Jouw niveau". Defaults to none: no column is theirs.
	ownTier?: Enums<'supporter_tier'>;
	// Whether the member's name is on the Thank you wall.
	isOnThankYouWall: boolean;
	// Shows a switch on the line of the Thank you wall instead of only its text.
	canChangeThankYouWall: boolean;
	// Saves the switch of the Thank you wall.
	onThankYouWallChange: (isOn: boolean) => void;
};

// "Wat je krijgt": what each tier gets in Discord and as recognition, as a table with a column per tier. From the
// tablet up the three tiers stand side by side with their amounts; below it the choice above the table shows one tier,
// with the total it starts at under the choice, and what that tier lacks says from which tier it comes. Then the button to Ko-fi, also for who already gives: giving again raises the
// total.
const SupporterPerks = ({
	ownTier,
	isOnThankYouWall,
	canChangeThankYouWall,
	onThankYouWallChange,
}: SupporterPerksProps) => {
	// The tier a phone shows: the member's own, else the first.
	const [pickedTier, setPickedTier] = useState<Enums<'supporter_tier'>>(ownTier ?? 'shatei');
	const pickedFromCents = SUPPORTER_TIERS.find((tier) => tier.id === pickedTier)?.fromCents;

	return (
		<Card title="Wat je krijgt">
			<SegmentedControl
				items={SUPPORTER_TIERS.map((tier) => ({
					value: tier.id,
					label: tier.name,
				}))}
				value={pickedTier}
				ariaLabel="Niveau"
				onValueChange={setPickedTier}
			/>
			{pickedFromCents !== undefined && (
				<p className="body is-small own-support-threshold">{`Vanaf ${formatEuros(pickedFromCents)} in totaal`}</p>
			)}
			<table className="own-support-perks">
				<thead className="own-support-perks-head">
					<tr>
						<td />
						{SUPPORTER_TIERS.map((tier) => (
							<th
								key={tier.id}
								scope="col"
								className={getTierColumnClasses(tier.id, ownTier, pickedTier)}
							>
								<span className="own-support-perks-name">{tier.name}</span>
								<span className="own-support-perks-amount">{formatEuros(tier.fromCents)}</span>
								{tier.id === ownTier && (
									<Tag
										value="Jouw niveau"
										isPill
									/>
								)}
							</th>
						))}
					</tr>
				</thead>
				{SUPPORTER_PERKS.map((group) => (
					<tbody key={group.title}>
						<tr>
							<th
								scope="colgroup"
								colSpan={SUPPORTER_TIERS.length + 1}
								className="own-support-perks-group"
							>
								{group.title}
							</th>
						</tr>
						{group.items.map((perk) => (
							<SupporterPerkRow
								key={perk.text}
								perk={perk}
								ownTier={ownTier}
								pickedTier={pickedTier}
								isOnThankYouWall={isOnThankYouWall}
								canChangeThankYouWall={canChangeThankYouWall}
								onThankYouWallChange={onThankYouWallChange}
							/>
						))}
					</tbody>
				))}
			</table>
			<Button
				value="Steun via Ko-fi"
				icon="arrow-up-right"
				url={KOFI_URL}
				target="_blank"
			/>
		</Card>
	);
};

const OwnSupportPage = () => {
	const { own } = useDashboard();
	const card = useQuery(ownCardQuery(own));
	const saveThankYouWall = useSaveThankYouWall(own);

	return (
		<div className="own-support">
			<DashboardPage
				{...getOwnSupportHeader(card.data)}
				query={card}
				failedText="Je supporterstand is niet geladen."
			>
				{(ownCard) => {
					// Only who gave may switch their name on (the database refuses it otherwise), but a name that is on can
					// always be switched off, also after its Ko-fi name was linked to someone else.
					const canChangeThankYouWall = ownCard.support.mayBeOnThankYouWall || ownCard.isOnThankYouWall;

					return (
						<>
							<OwnSupportSummary support={ownCard.support} />
							<SupporterPerks
								ownTier={ownCard.support.tier}
								isOnThankYouWall={ownCard.isOnThankYouWall}
								canChangeThankYouWall={canChangeThankYouWall}
								onThankYouWallChange={(isOn) => saveThankYouWall.mutate(isOn)}
							/>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default OwnSupportPage;
