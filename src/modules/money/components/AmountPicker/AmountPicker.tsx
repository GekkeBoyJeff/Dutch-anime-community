'use client';

// 'use client' makes this component also run in the browser: it handles clicks and typing.
import { useState } from 'react';
import type { ChangeEvent } from 'react';

import { classNames } from '@/lib/classNames';
import { formatPrice } from '@/lib/formatEuros';
import Button from '@/materials/basics/Button/Button';
import Form from '@/materials/forms/Form/Form';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/forms/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { getGivenCents, getGivenTier, MINIMUM_CENTS, START_CHOICE } from '@/modules/money/lib/readAmountChoice';
import type { AmountChoice } from '@/modules/money/lib/readAmountChoice';
import { KOFI_URL, SUPPORTER_TIERS } from '@/modules/money/lib/supporterTiers';

export type AmountPickerProps = {
	// The current choice. The page keeps it, so the card and the rewards beside the picker can follow it.
	value: AmountChoice;
	// Called with the new choice when an amount is chosen or typed.
	onValueChange: (value: AmountChoice) => void;
};

// The most characters your own amount may have, such as 9999,99.
const MAX_AMOUNT_LENGTH = 7;

// What may be typed as your own amount: digits, then at most one comma or point with up to two digits ('7,50', '12.').
const TYPED_AMOUNT_PATTERN = /^\d*(?:[.,]\d{0,2})?$/;

const focusField = (input: HTMLInputElement | null) => input?.focus();

/**
 * AmountPicker is the choice of how much to give to DAC, once, on Ko-fi: a bar with the amount of each supporter tier
 * and "Eigen bedrag", which turns the bar into a field for an amount of your own, and under it the button that opens
 * Ko-fi with the amount in its words.
 */
const AmountPicker = ({
	value,
	onValueChange,
}: AmountPickerProps) => {
	const [isTyping, setIsTyping] = useState(false);
	const cents = getGivenCents(value);
	const tier = getGivenTier(value);
	const isEnough = cents >= MINIMUM_CENTS;
	const isOwn = value.option === 'own';
	// A reward beside the picker can choose a tier while the field is open; the bar then shows that choice.
	const isFieldOpen = isTyping && isOwn;
	const items: SegmentedControlItem<AmountChoice['option']>[] = [
		...SUPPORTER_TIERS.map((item) => ({
			value: item.id,
			label: formatPrice(item.fromCents),
			sub: item.name,
		})),
		{
			value: 'own',
			label: isOwn && isEnough ? formatPrice(cents) : 'Eigen',
			sub: isOwn && tier ? tier.name : 'bedrag',
		},
	];

	// What the amount gives, beside the field: the tier, that it is too little for Ko-fi, or that it gives no edge.
	const getAnswer = (): string => {
		if (!isEnough) {
			return `Vanaf ${formatPrice(MINIMUM_CENTS)}`;
		}

		return tier?.name ?? 'Zonder rand';
	};

	const handleChoose = (option: AmountChoice['option']) => {
		setIsTyping(option === 'own');
		onValueChange({
			...value,
			option,
		});
	};

	// Typing that cannot become an amount (letters, a second comma, a third decimal) is left out: the field keeps what it
	// had.
	const handleAmountChange = (event: ChangeEvent<HTMLInputElement>) => {
		if (TYPED_AMOUNT_PATTERN.test(event.target.value)) {
			onValueChange({
				option: 'own',
				ownAmount: event.target.value,
			});
		}
	};

	// Closes the field: the bar shows the amount, or without one the middle tier again.
	const handleDone = () => {
		setIsTyping(false);
		onValueChange({
			...value,
			option: isEnough ? 'own' : START_CHOICE.option,
		});
	};

	return (
		<div
			className="amount-picker"
			data-colorset="white"
		>
			{!isFieldOpen && (
				<SegmentedControl
					size="large"
					ariaLabel="Kies een bedrag"
					items={items}
					value={value.option}
					onValueChange={handleChoose}
				/>
			)}
			{isFieldOpen && (
				<Form
					className="amount-picker-own"
					onSubmit={handleDone}
				>
					<TextInput
						ref={focusField}
						variant="plain"
						prefix="€"
						inputMode="decimal"
						autoComplete="off"
						value={value.ownAmount}
						maxLength={MAX_AMOUNT_LENGTH}
						placeholder="20"
						aria-label="Eigen bedrag in euro"
						onChange={handleAmountChange}
					/>
					<span
						aria-live="polite"
						className={classNames('body', 'is-small', 'amount-picker-answer', !isEnough && value.ownAmount !== '' && 'is-warning')}
					>
						{getAnswer()}
					</span>
					<Button
						type="submit"
						variant="tertiary"
						icon={isEnough ? 'check' : 'close'}
						ariaLabel={isEnough ? 'Dit bedrag geven' : 'Terug naar de bedragen'}
					/>
				</Form>
			)}
			<Button
				value={isEnough ? `Steun ${formatPrice(cents)} via Ko-fi` : 'Steun via Ko-fi'}
				url={KOFI_URL}
				target="_blank"
				icon="arrow-up-right"
				isWide
			/>
		</div>
	);
};

export default AmountPicker;
