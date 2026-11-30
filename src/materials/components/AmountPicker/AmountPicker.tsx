'use client';

// AmountPicker is the choice of how much to give to DAC, once, on Ko-fi: three fixed amounts that each give a tier (and
// an edge on your member card), or an amount of your own. Under the choice stands what you get with it, and the button
// that opens Ko-fi with the amount in its text. It always sits on a white card, beside the member card that shows the edge.

// 'use client' makes this component also run in the browser: the chosen amount and your own amount are React state.
import { useId, useState } from 'react';
import type { ChangeEvent } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { MemberCardTier } from '@/materials/components/MemberCard/MemberCard';

// One of the fixed amounts to choose.
export type AmountTier = {
	// Which supporter tier this amount gives (see MemberCardTier). A member who gave reaches one for good, and their card
	// gets the edge of it.
	tier: MemberCardTier;
	// The name of the tier on screen: 'Kaikei'.
	name: string;
	// The amount in euros: 7.5.
	amount: number;
	// What you get with it, one short line each: 'Een gouden rand en glans op je kaart'.
	benefits?: string[];
};

export type AmountPickerProps = {
	// The question above the amounts: 'Kies een bedrag'.
	title: string;
	// The fixed amounts, from small to large: Shatei €5, Kaikei €7,50 and Kyoudai €12,50. Defaults to none.
	items?: AmountTier[];
	// What you get with an amount of your own below the smallest tier, which gives no edge. Defaults to none.
	ownBenefits?: string[];
	// The words beside your own amount, with the smallest amount Ko-fi takes: 'vanaf €1'.
	minimumLabel?: string;
	// The DAC page on Ko-fi, where the donation is made.
	url: string;
	// The line above the button, about what happens after Ko-fi: 'Je rondt het af op Ko-fi. Je naam en tier zetten we
	// daarna zelf op je kaart.'.
	note?: string;
	// The small line under the button: 'Eenmalig. Geen abonnement, je zit nergens aan vast.'.
	footnote?: string;
	// The tier chosen at the start, or null for an amount of your own. Defaults to kaikei.
	defaultTier?: MemberCardTier | null;
	// Called with the tier the choice gives, so the page can give the member card beside it the edge of that tier.
	// An amount of your own gives the highest tier it reaches (€8 is Kaikei), or null below the smallest tier.
	onTierChange?: (tier: MemberCardTier | null) => void;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The value of the choice for an amount of your own.
const OWN = 'own';

// The smallest amount Ko-fi takes, in euros.
const MINIMUM_AMOUNT = 1;

// Writes an amount the Dutch way, without cents when there are none: 5 → '€5', 7.5 → '€7,50'.
const formatEuro = (amount: number): string => {
	if (Number.isInteger(amount)) {
		return `€${amount}`;
	}

	return `€${amount.toFixed(2).replace('.', ',')}`;
};

const AmountPicker = ({
	title,
	items = [],
	ownBenefits = [],
	minimumLabel,
	url,
	note,
	footnote,
	defaultTier = 'kaikei',
	onTierChange,
	className,
}: AmountPickerProps) => {
	// useId gives an id that is unique on the page and the same in the build and in the browser: it names the radio group
	// and links the title to it.
	const name = useId();
	const [chosen, setChosen] = useState<MemberCardTier | typeof OWN>(defaultTier ?? OWN);
	const [ownAmount, setOwnAmount] = useState('');

	const chosenTier = items.find((tier) => tier.tier === chosen);
	const ownValue = Number(ownAmount);
	// The amount in the button: the tier's, or your own once it reaches the minimum.
	const amount = chosenTier?.amount ?? (ownValue >= MINIMUM_AMOUNT ? ownValue : undefined);

	// The tier an amount of your own reaches: the highest one whose amount it is at least. The tiers run from small
	// to large, so the last one that fits wins.
	const findReachedTier = (value: number): MemberCardTier | null => {
		let reached: MemberCardTier | null = null;

		for (const tier of items) {
			if (value >= tier.amount) {
				reached = tier.tier;
			}
		}

		return reached;
	};

	const ownTier = findReachedTier(ownValue);
	// Which "what you get" shows: the chosen tier's, or with your own amount the tier it reaches (else 'Zonder rand').
	const visibleDetail = chosen === OWN ? ownTier ?? OWN : chosen;

	const handleChoose = (next: MemberCardTier | typeof OWN) => {
		setChosen(next);
		onTierChange?.(next === OWN ? ownTier : next);
	};

	const handleOwnAmountChange = (event: ChangeEvent<HTMLInputElement>) => {
		setOwnAmount(event.target.value);
		onTierChange?.(findReachedTier(Number(event.target.value)));
	};

	return (
		// The card is white on every coloured section, so it carries the white colorset itself.
		<div
			className={classNames('amount-picker', className)}
			data-colorset="white"
		>
			<p
				className="amount-picker-title"
				id={`${name}-title`}
			>
				{title}
			</p>

			<div
				role="radiogroup"
				aria-labelledby={`${name}-title`}
			>
				<Columns className="amount-picker-options">
					{items.map((tier) => (
						<Column
							key={tier.tier}
							span={6}
						>
							<label className={classNames('amount-picker-option', chosen === tier.tier && 'is-chosen')}>
								<input
									type="radio"
									name={name}
									value={tier.tier}
									checked={chosen === tier.tier}
									onChange={() => handleChoose(tier.tier)}
									className="sr-only"
								/>
								<span className="amount-picker-amount">{formatEuro(tier.amount)}</span>
								<span className="amount-picker-tier">
									<span
										className={classNames('amount-picker-metal', `is-${tier.tier}`)}
										aria-hidden="true"
									/>
									{tier.name}
								</span>
							</label>
						</Column>
					))}
					{/* Your own amount: once chosen, the field takes the place of the words "Eigen bedrag" in the option. Both
					    always sit in the same grid cell and only one shows, so the option keeps its height whichever is
					    visible (even when "Eigen bedrag" wraps onto two lines). The field is outside the radio's <label>,
					    because a label may only hold the one control it labels; "Eigen bedrag" is a second label for it. */}
					<Column span={6}>
						<div className={classNames('amount-picker-option', chosen === OWN && 'is-chosen')}>
							<span className="amount-picker-own-slot">
								<label
									htmlFor={`${name}-own`}
									className={classNames('amount-picker-amount', chosen === OWN && 'is-hidden')}
								>
									Eigen bedrag
								</label>
								<span
									className={classNames('amount-picker-amount', 'amount-picker-own', chosen !== OWN && 'is-hidden')}
									inert={chosen !== OWN}
								>
									<span aria-hidden="true">€</span>
									<input
										type="number"
										inputMode="decimal"
										min={MINIMUM_AMOUNT}
										step="0.5"
										value={ownAmount}
										onChange={handleOwnAmountChange}
										placeholder="20"
										aria-label="Je eigen bedrag in euro"
										className="amount-picker-own-input"
									/>
								</span>
							</span>
							<label className="amount-picker-own-choice">
								<input
									id={`${name}-own`}
									type="radio"
									name={name}
									value={OWN}
									checked={chosen === OWN}
									onChange={() => handleChoose(OWN)}
									className="sr-only"
								/>
								<span className="amount-picker-tier">
									{chosen === OWN && minimumLabel ? minimumLabel : 'Zonder rand'}
								</span>
							</label>
						</div>
					</Column>
				</Columns>
			</div>

			{/* What you get, for every choice at once, stacked in one grid cell: only the chosen one shows (with your
			    own amount, the one of the tier it reaches). So the picker is always as tall as its longest choice, and
			    nothing on the page jumps when you pick another amount (no layout shift). The hidden ones are `inert`:
			    they cannot be focused or read out. */}
			<div className="amount-picker-details">
				{[...items.map((tier) => tier.tier), OWN].map((option) => {
					const optionTier = items.find((tier) => tier.tier === option);
					const optionBenefits = optionTier ? optionTier.benefits ?? [] : ownBenefits;
					const isChosen = option === visibleDetail;

					return (
						<div
							key={option}
							className={classNames('amount-picker-detail', isChosen && 'is-chosen')}
							inert={!isChosen}
						>
							<div className="amount-picker-benefits">
								<p className="amount-picker-benefits-title">
									{optionTier ? `Bij ${optionTier.name}` : 'Zonder rand'}
								</p>
								<ul className="amount-picker-benefit-list">
									{optionBenefits.map((benefit) => (
										<li
											key={benefit}
											className="amount-picker-benefit"
										>
											<Icon name="check" />
											{benefit}
										</li>
									))}
								</ul>
							</div>
						</div>
					);
				})}
			</div>

			{note && (
				<p className="amount-picker-note">
					<Icon name="info" />
					{note}
				</p>
			)}

			<Button
				value={amount === undefined ? 'Steun via Ko-fi' : `Steun ${formatEuro(amount)} via Ko-fi`}
				url={url}
				target="_blank"
				icon="arrow-up-right"
				isWide
			/>

			{footnote && (
				<p className="amount-picker-footnote">{footnote}</p>
			)}
		</div>
	);
};

export default AmountPicker;
