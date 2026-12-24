'use client';

import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Switch from '@/materials/forms/Switch/Switch';
import type { OwnCard, OwnSupport } from '@/modules/me/data/ownCard';
import { ownCardQuery, useSaveThankYouWall } from '@/modules/me/data/ownCard';
import type { SupporterPerk } from '@/modules/money/lib/supporterTiers';
import { KOFI_URL, SUPPORTER_PERKS, SUPPORTER_TIERS } from '@/modules/money/lib/supporterTiers';
import type { Enums } from '@/types/database.types';

// The header: only the breadcrumb, since the dark block names the page. Its title, which is read out as the page's
// heading, is "Supporter" for who has a tier, and "Supporter worden" under the crumb "Steun DAC" for who has none.
// While the card loads it says "Supporter".
const getOwnSupportHeader = (ownCard: OwnCard | undefined): DashboardPageHeader => {
	if (!ownCard || ownCard.support.tier) {
		return {
			variant: 'breadcrumb',
			title: 'Supporter',
		};
	}

	return {
		variant: 'breadcrumb',
		title: 'Supporter worden',
		crumb: 'Steun DAC',
	};
};

type OwnSupportSummaryProps = {
	// What the member gave on Ko-fi.
	support: OwnSupport;
};

// The dark block on top: "Supporter" small over your tier in large letters, the three tiers as bars, gold up to yours,
// and since when you give and how much in all; without a tier "Supporter worden" small over "Steun DAC", why, and
// Amelia waving beside it.
const OwnSupportSummary = ({ support }: OwnSupportSummaryProps) => {
	const ownTier = SUPPORTER_TIERS.find((tier) => tier.id === support.tier);

	if (!ownTier || !support.since) {
		return (
			<div
				className="own-support-summary has-media"
				data-colorset="dark"
			>
				<div className="own-support-summary-name">
					<Title
						text="Supporter worden"
						size="caption"
						className="own-support-summary-label"
					/>
					<Title
						text="Steun DAC"
						size="headline"
						element="p"
					/>
				</div>
				<p className="body is-small own-support-summary-text">Met een donatie via Ko-fi houd je DAC draaiende. Je krijgt er iets voor terug in de server.</p>
				<Media
					variant="plain"
					src="/media/amelia-zwaait.webp"
					alt=""
					size={{
						default: 128,
						tablet: 170,
						desktop: 210,
					}}
					ratio="1by1"
					mode="fit"
				/>
			</div>
		);
	}

	const month = formatDate(support.since, 'monthWithYear');

	return (
		<div
			className="own-support-summary"
			data-colorset="dark"
		>
			<div className="own-support-summary-name">
				<Title
					text="Supporter"
					size="caption"
					className="own-support-summary-label"
				/>
				<Title
					text={ownTier.name}
					size="headline"
					element="p"
				/>
			</div>
			<span className="own-support-summary-steps">
				{SUPPORTER_TIERS.map((tier) => (
					<span
						key={tier.id}
						className={classNames('own-support-summary-step', tier.fromCents <= ownTier.fromCents && 'is-reached')}
					/>
				))}
			</span>
			<p className="body is-small own-support-summary-text">{`Je steunt DAC sinds ${month} via Ko-fi, samen ${formatEuros(support.totalCents)}.`}</p>
		</div>
	);
};

type SupporterPerkTextProps = {
	// The line.
	perk: SupporterPerk;
	// Whether the member's name is on the Thank you wall.
	isOnThankYouWall: boolean;
	// Shows a switch on the line of the Thank you wall instead of only its text.
	canChangeThankYouWall: boolean;
	// Saves the switch of the Thank you wall.
	onThankYouWallChange: (isOn: boolean) => void;
};

// The words of a perk, or on the line of the Thank you wall the switch that puts your name on it, for who may.
const SupporterPerkText = ({
	perk,
	isOnThankYouWall,
	canChangeThankYouWall,
	onThankYouWallChange,
}: SupporterPerkTextProps) => {
	if (perk.isThankYouWall && canChangeThankYouWall) {
		return (
			<Switch
				label={perk.text}
				checked={isOnThankYouWall}
				size="compact"
				onCheckedChange={onThankYouWallChange}
			/>
		);
	}

	return <span className="body is-small own-support-perk-text">{perk.text}</span>;
};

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

// What one tier gets, for a phone: the choice of a tier above it, and per group a line for each perk, with a check, or
// with a cross and from which tier it comes.
const SupporterPerkList = ({
	ownTier,
	isOnThankYouWall,
	canChangeThankYouWall,
	onThankYouWallChange,
}: SupporterPerksProps) => {
	// The tier the list shows: the member's own, else the first.
	const [pickedTier, setPickedTier] = useState<Enums<'supporter_tier'>>(ownTier ?? 'shatei');
	const pickedFromCents = SUPPORTER_TIERS.find((tier) => tier.id === pickedTier)?.fromCents ?? 0;

	return (
		<div className="own-support-list">
			<SegmentedControl
				items={SUPPORTER_TIERS.map((tier) => ({
					value: tier.id,
					label: tier.name,
					sub: formatEuros(tier.fromCents),
				}))}
				value={pickedTier}
				ariaLabel="Niveau"
				onValueChange={setPickedTier}
			/>
			<div className="own-support-list-perks">
				{SUPPORTER_PERKS.map((group) => (
					<Fragment key={group.title}>
						<p className="own-support-list-group">{group.title}</p>
						<ul>
							{group.items.map((perk) => {
								const isIncluded = pickedFromCents >= perk.fromTier.fromCents;

								return (
									<li
										key={perk.text}
										className={classNames('own-support-list-perk', !isIncluded && 'is-missing')}
									>
										<Icon name={isIncluded ? 'check' : 'close'} />
										<SupporterPerkText
											perk={perk}
											isOnThankYouWall={isOnThankYouWall}
											canChangeThankYouWall={canChangeThankYouWall}
											onThankYouWallChange={onThankYouWallChange}
										/>
										{!isIncluded && (
											<span className="own-support-list-from">{`Vanaf ${perk.fromTier.name}`}</span>
										)}
									</li>
								);
							})}
						</ul>
					</Fragment>
				))}
			</div>
		</div>
	);
};

// What each tier gets, from the tablet up: a table with a column per tier, its name and the total it starts at on top,
// and the member's own column white with "Jouw niveau"; a check where a tier gets the perk, a dash where it does not.
const SupporterPerkTable = ({
	ownTier,
	isOnThankYouWall,
	canChangeThankYouWall,
	onThankYouWallChange,
}: SupporterPerksProps) => (
	<table className="own-support-table">
		<thead>
			<tr>
				<td />
				{SUPPORTER_TIERS.map((tier) => (
					<th
						key={tier.id}
						scope="col"
						className={classNames('own-support-table-tier', tier.id === ownTier && 'is-own')}
					>
						<span className="own-support-table-name">{tier.name}</span>
						<span className="own-support-table-amount">{formatEuros(tier.fromCents)}</span>
						{tier.id === ownTier && <span className="own-support-table-own">Jouw niveau</span>}
					</th>
				))}
			</tr>
		</thead>
		{SUPPORTER_PERKS.map((group) => (
			<tbody
				key={group.title}
				className="own-support-table-rows"
			>
				<tr>
					<th
						scope="rowgroup"
						className="own-support-table-group"
					>
						{group.title}
					</th>
					{SUPPORTER_TIERS.map((tier) => (
						<td
							key={tier.id}
							className={classNames('own-support-table-cell', tier.id === ownTier && 'is-own')}
						/>
					))}
				</tr>
				{group.items.map((perk) => (
					<tr
						key={perk.text}
						className="own-support-table-row"
					>
						<th
							scope="row"
							className="own-support-table-perk"
						>
							<SupporterPerkText
								perk={perk}
								isOnThankYouWall={isOnThankYouWall}
								canChangeThankYouWall={canChangeThankYouWall}
								onThankYouWallChange={onThankYouWallChange}
							/>
						</th>
						{SUPPORTER_TIERS.map((tier) => (
							<td
								key={tier.id}
								className={classNames('own-support-table-cell', tier.id === ownTier && 'is-own')}
							>
								{tier.fromCents >= perk.fromTier.fromCents && (
									<>
										<Icon name="check" />
										<VisuallyHidden value="Inbegrepen" />
									</>
								)}
								{tier.fromCents < perk.fromTier.fromCents && (
									<>
										<span className="own-support-table-none" />
										<VisuallyHidden value={`Vanaf ${perk.fromTier.name}`} />
									</>
								)}
							</td>
						))}
					</tr>
				))}
			</tbody>
		))}
	</table>
);

// "Wat je krijgt": what the tiers get in Discord and as recognition, one tier at a time on a phone and side by side from
// the tablet up, then the button to Ko-fi: the dark button for who does not give yet, and an outline for a supporter,
// who can give again to raise their total.
const SupporterPerks = (props: SupporterPerksProps) => (
	<div className="own-support-perks">
		<Title
			text="Wat je krijgt"
			size={4}
			element="h2"
		/>
		<SupporterPerkList {...props} />
		<SupporterPerkTable {...props} />
		<Button
			value="Steun via Ko-fi"
			variant={props.ownTier ? 'outline' : 'tertiary'}
			icon="external-link"
			url={KOFI_URL}
			target="_blank"
		/>
	</div>
);

/**
 * OwnSupportPage is "Jij › Supporter", at /dashboard/jij/supporter/: under only the breadcrumb, a dark block that names
 * the page ("Supporter") with your tier, since when you give on Ko-fi and how much in all, or ("Supporter worden")
 * "Steun DAC" with Amelia without a tier; what each tier gets, as a table of the
 * three tiers side by side from the tablet up and one tier at a time on a phone; the switch for your name on the Thank
 * you wall once you gave; and the button to Ko-fi. It reads the same card as Jij, Start and the card button
 * (ownCardQuery), which holds what `my_support()` says about you.
 */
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
