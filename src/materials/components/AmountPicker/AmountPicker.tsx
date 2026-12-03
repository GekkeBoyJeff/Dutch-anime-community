'use client';

// AmountPicker is the choice of how much to give to DAC, once, on Ko-fi: the chosen amount large with the tier it gives,
// which is also the field for an amount of your own; under it the amounts as chips, what you get with the choice, and the
// button that opens Ko-fi with the amount in its text.

// 'use client' makes this component also run in the browser: it handles clicks and typing, and moves the cursor.
import { useId, useRef } from 'react';
import type { ChangeEvent, FocusEvent } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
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

// What the picker shows, as a page stores it: its words, the amounts and the DAC page on Ko-fi.
export type AmountPickerContent = {
	// The question above the amount: 'Kies een bedrag'.
	title: string;
	// The fixed amounts, from small to large: Shatei €5, Kaikei €7,50 and Kyoudai €12,50. Defaults to none.
	items?: AmountTier[];
	// What you get with an amount of your own below the smallest tier, which gives no edge. Defaults to none.
	ownBenefits?: string[];
	// The DAC page on Ko-fi, where the donation is made.
	url: string;
	// The line under the button, about Ko-fi: 'Je rondt het af op Ko-fi. Je naam en tier zetten we daarna zelf op je
	// kaart. Eenmalig. Geen abonnement, je zit nergens aan vast.'.
	note?: string;
};

// The choice in the picker: one of the tiers, or an amount of your own.
export type AmountChoice = {
	// The chosen tier, or 'own' for an amount of your own.
	option: MemberCardTier | 'own';
	// Your own amount as it was typed, with a comma or a point: '7,50'. Empty until you type.
	ownAmount: string;
};

export type AmountPickerProps = AmountPickerContent & {
	// The current choice. The page keeps it, so the member card beside the picker can show its edge.
	value: AmountChoice;
	// Called with the new choice when a chip is chosen or an amount is typed.
	onValueChange: (value: AmountChoice) => void;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// The smallest amount Ko-fi takes, in euros.
const MINIMUM_AMOUNT = 1;

// The most characters your own amount may have, such as 9999,99: more would make the large amount wider than the picker.
const MAX_AMOUNT_LENGTH = 7;

// What may be typed as your own amount: digits, then at most one comma or point with up to two digits ('7,50', '12.').
const TYPED_AMOUNT_PATTERN = /^\d*(?:[.,]\d{0,2})?$/;

// An amount the Dutch way, without cents when there are none: 5 → '5', 7.5 → '7,50'.
const AMOUNT_FORMAT = new Intl.NumberFormat('nl-NL', {
	minimumFractionDigits: 2,
	trailingZeroDisplay: 'stripIfInteger',
});

// Reads an amount as typed, with a comma or a point: '7,5' → 7.5. Anything else is 0.
const parseAmount = (typed: string): number => {
	const amount = Number(typed.replace(',', '.'));

	return Number.isFinite(amount) ? amount : 0;
};

// What: the tier a choice gives: the chosen tier, or with an amount of your own the highest tier it reaches (€8 gives
// Kaikei); nothing below the smallest tier.
// Why: the picker writes the tier beside the amount, and the page gives the member card beside it the edge of the same
// tier, so both count it here.
// Use: const tier = getGivenTier(items, choice)?.tier;
export const getGivenTier = (items: AmountTier[], choice: AmountChoice): AmountTier | undefined => {
	if (choice.option !== 'own') {
		return items.find((tier) => tier.tier === choice.option);
	}

	const ownValue = parseAmount(choice.ownAmount);

	// The tiers run from small to large, so the last one the amount reaches wins.
	return items.findLast((tier) => ownValue >= tier.amount);
};

type TierLineProps = {
	// The id the amount field points at (aria-describedby).
	id: string;
	// Whether your own amount is below the smallest amount Ko-fi takes.
	isBelowMinimum: boolean;
	// The tier the choice gives. Defaults to none: an amount below the smallest tier.
	tier?: AmountTier;
};

// The line beside the large amount: the tier it gives with its metal, "Zonder rand", or Ko-fi's minimum. It changes
// while you type, so a screen reader reads it out when it does.
const TierLine = ({
	id,
	isBelowMinimum,
	tier,
}: TierLineProps) => (
	<span
		id={id}
		aria-live="polite"
		className="amount-picker-tier-line"
	>
		{isBelowMinimum && (
			<span className="amount-picker-tier is-warning">
				<Icon name="info" />
				Ko-fi neemt vanaf €1
			</span>
		)}
		{!isBelowMinimum && tier && (
			<span className="amount-picker-tier">
				<span
					className={classNames('amount-picker-metal', `is-${tier.tier}`)}
					aria-hidden="true"
				/>
				{tier.name}
			</span>
		)}
		{!isBelowMinimum && !tier && (
			<span className="amount-picker-tier">Zonder rand · vanaf €1</span>
		)}
	</span>
);

type AmountChipProps = {
	// The name of the radio group the chip belongs to.
	name: string;
	// The choice it stands for.
	option: AmountChoice['option'];
	// The words on the chip: '€7,50', 'Eigen bedrag'.
	value: string;
	// Whether it is the current choice.
	isChosen: boolean;
	// Called when it is chosen.
	onChoose: () => void;
};

// One chip of the radio group: a radio button, hidden, inside a pill with the words.
const AmountChip = ({
	name,
	option,
	value,
	isChosen,
	onChoose,
}: AmountChipProps) => (
	<label className={classNames('amount-picker-chip', isChosen && 'is-chosen')}>
		<input
			type="radio"
			name={name}
			value={option}
			checked={isChosen}
			onChange={onChoose}
			className="sr-only"
		/>
		{value}
	</label>
);

type BenefitListProps = {
	// What a choice gives, one line each.
	items: string[];
	// Whether it is the list of the current choice. The others stay in place, hidden, so the picker keeps its height.
	isVisible: boolean;
};

// What one choice gives, each line with a check.
const BenefitList = ({
	items,
	isVisible,
}: BenefitListProps) => (
	<ul className={classNames('amount-picker-benefits', isVisible && 'is-visible')}>
		{items.map((benefit) => (
			<li
				key={benefit}
				className="amount-picker-benefit"
			>
				<Icon
					name="check"
					className="amount-picker-check"
				/>
				{benefit}
			</li>
		))}
	</ul>
);

const AmountPicker = ({
	title,
	items = [],
	ownBenefits = [],
	url,
	note,
	value,
	onValueChange,
	className,
}: AmountPickerProps) => {
	// useId gives an id that is unique on the page and the same in the build and in the browser: it names the radio group
	// and links the title and the tier to the parts they describe.
	const name = useId();
	const inputRef = useRef<HTMLInputElement>(null);

	const isOwn = value.option === 'own';
	const givenTier = getGivenTier(items, value);
	const chosenTier = isOwn ? undefined : givenTier;
	const ownValue = parseAmount(value.ownAmount);
	const isBelowMinimum = isOwn && ownValue > 0 && ownValue < MINIMUM_AMOUNT;
	// The amount in the button: the tier's, or your own once it reaches the minimum.
	const amount = chosenTier?.amount ?? (ownValue >= MINIMUM_AMOUNT ? ownValue : undefined);
	const fieldValue = chosenTier ? AMOUNT_FORMAT.format(chosenTier.amount) : value.ownAmount;

	const handleChooseTier = (tier: MemberCardTier) => {
		onValueChange({
			option: tier,
			ownAmount: value.ownAmount,
		});
	};

	// Choosing "Eigen bedrag" empties the large amount and puts the cursor in it.
	const handleChooseOwn = () => {
		onValueChange({
			option: 'own',
			ownAmount: '',
		});
		inputRef.current?.focus();
	};

	// Clicking the large amount makes it the field for your own amount, emptied. Tabbing into it changes nothing.
	const handleFieldClick = () => {
		if (!isOwn) {
			handleChooseOwn();
		}
	};

	// Focus selects the amount shown, so typing replaces it.
	const handleFieldFocus = (event: FocusEvent<HTMLInputElement>) => {
		event.currentTarget.select();
	};

	// Typing that cannot become an amount (letters, a second comma, a third decimal) is left out: the field keeps what it
	// had.
	const handleFieldChange = (event: ChangeEvent<HTMLInputElement>) => {
		if (!TYPED_AMOUNT_PATTERN.test(event.target.value)) {
			return;
		}

		onValueChange({
			option: 'own',
			ownAmount: event.target.value,
		});
	};

	return (
		<div className={classNames('amount-picker', className)}>
			<p
				className="amount-picker-title"
				id={`${name}-title`}
			>
				{title}
			</p>

			<div className="amount-picker-amount">
				<label className={classNames('amount-picker-field', isOwn && 'is-own')}>
					<span aria-hidden="true">€</span>
					{/* size keeps the field as wide as its text in browsers without field-sizing (AmountPicker.scss). */}
					<input
						ref={inputRef}
						type="text"
						inputMode="decimal"
						value={fieldValue}
						size={Math.max(fieldValue.length, 2)}
						maxLength={MAX_AMOUNT_LENGTH}
						placeholder="20"
						onClick={handleFieldClick}
						onFocus={handleFieldFocus}
						onChange={handleFieldChange}
						aria-label="Bedrag in euro"
						aria-describedby={`${name}-tier`}
						className="amount-picker-input"
					/>
				</label>
				<TierLine
					id={`${name}-tier`}
					isBelowMinimum={isBelowMinimum}
					tier={givenTier}
				/>
			</div>

			<div
				role="radiogroup"
				aria-labelledby={`${name}-title`}
				className="amount-picker-chips"
			>
				{items.map((tier) => (
					<AmountChip
						key={tier.tier}
						name={name}
						option={tier.tier}
						value={`€${AMOUNT_FORMAT.format(tier.amount)}`}
						isChosen={value.option === tier.tier}
						onChoose={() => handleChooseTier(tier.tier)}
					/>
				))}
				<AmountChip
					name={name}
					option="own"
					value="Eigen bedrag"
					isChosen={isOwn}
					onChoose={handleChooseOwn}
				/>
			</div>

			{/* What you get with every choice, stacked in one grid cell (AmountPicker.scss): only the given one is visible,
			    so the picker is always as tall as its longest list and nothing on the page jumps when you choose. A hidden
			    list is also hidden from screen readers. */}
			<div className="amount-picker-details">
				{items.map((tier) => (
					<BenefitList
						key={tier.tier}
						items={tier.benefits ?? []}
						isVisible={givenTier?.tier === tier.tier}
					/>
				))}
				<BenefitList
					items={ownBenefits}
					isVisible={!givenTier}
				/>
			</div>

			<Button
				value={amount === undefined ? 'Steun via Ko-fi' : `Steun €${AMOUNT_FORMAT.format(amount)} via Ko-fi`}
				url={url}
				target="_blank"
				icon="arrow-up-right"
				isWide
				className="amount-picker-button"
			/>

			{note && (
				<p className="amount-picker-note">{note}</p>
			)}
		</div>
	);
};

export default AmountPicker;
