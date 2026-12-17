'use client';

// AddressField is the field of the mail addresses a mail goes to: each chosen one as a chip with its face, name and
// address, and while typing the people and organisations that match, grouped under their organisation, each address on
// a tile, to choose; a full address typed becomes a chip of its own.

import { Combobox } from '@base-ui/react/combobox';
import { useState } from 'react';

import { matchesSearch } from '@/lib/matchesSearch';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import MarkedText from '@/materials/basics/MarkedText/MarkedText';

// A mail address, with the name of whom it belongs to.
export type AddressChoice = {
	address: string;
	// Whose it is ("Mark Peters"): on its chip before the address, and under it in the suggestions. Defaults to none:
	// the address alone.
	name?: string;
};

// The addresses to suggest under one heading: an organisation with its addresses, or the people who wrote.
export type AddressFieldSection = {
	heading: string;
	// The icon before the heading.
	icon: IconName;
	items: AddressChoice[];
};

// An address another field of the same mail holds already, which the suggestions show grey with where it stands.
export type AddressFieldTaken = {
	address: string;
	// Where it stands ("staat al bij Aan").
	text: string;
};

export type AddressFieldProps = {
	// The addresses chosen.
	value: AddressChoice[];
	// Called with the addresses chosen after a choice or a chip taken off.
	onValueChange: (value: AddressChoice[]) => void;
	// What the field is for, for a screen reader ("Aan").
	ariaLabel: string;
	// The addresses it suggests while typing: what matches the heading, an address or a name shows.
	sections: AddressFieldSection[];
	// The addresses other fields of the mail hold, grey in the suggestions. Defaults to none.
	taken?: AddressFieldTaken[];
	// How many addresses it holds at most; once full, it has no place to type. Defaults to no limit.
	max?: number;
	// The grey text in the empty field ("Toevoegen"). Defaults to none.
	placeholder?: string;
};

// The group of the typed address, the last, without a heading.
const TYPED_GROUP = 'typed';

// Whether what was typed is a whole mail address: something, an @, and a domain with a dot.
const MAIL_ADDRESS = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

// A grouped list for Base UI: the value of a group is its heading.
type SuggestionGroup = {
	value: string;
	icon?: IconName;
	items: AddressChoice[];
};

// The suggestions that match what was typed: a section whose heading matches shows all its addresses, another only
// those whose address or name match; a chosen address is left out. An address another field holds comes after the
// others, and a section with only such addresses after the other sections, so the first suggestion, which Enter
// chooses, can be chosen. A whole address typed that is not among them comes last, to choose as it is.
const buildSuggestionGroups = (sections: AddressFieldSection[], typed: string, value: AddressChoice[], taken: Set<string>): SuggestionGroup[] => {
	const chosen = new Set(value.map((choice) => choice.address));
	const freeGroups: SuggestionGroup[] = [];
	const takenGroups: SuggestionGroup[] = [];
	const address = typed.trim().toLowerCase();

	for (const section of sections) {
		const isSectionFound = matchesSearch([section.heading], typed);
		const items = section.items.filter((item) => !chosen.has(item.address) && (isSectionFound || matchesSearch([item.address, item.name], typed)));
		const freeItems = items.filter((item) => !taken.has(item.address));
		const group = {
			value: section.heading,
			icon: section.icon,
			items: [...freeItems, ...items.filter((item) => taken.has(item.address))],
		};

		if (freeItems.length > 0) {
			freeGroups.push(group);
		} else if (items.length > 0) {
			takenGroups.push(group);
		}
	}

	const groups = [...freeGroups, ...takenGroups];
	const isSuggested = groups.some((group) => group.items.some((item) => item.address === address));

	if (MAIL_ADDRESS.test(address) && !isSuggested && !chosen.has(address)) {
		groups.push({
			value: TYPED_GROUP,
			items: [{ address }],
		});
	}

	return groups;
};

// The list opens once something is typed, its first suggestion marked. A choice, by click or Enter, becomes a chip and
// empties the typing; a chip's cross, or Backspace in the empty field, takes it off. A chip shows the name in front and
// the address after it, on a phone only the name; an address without a name stands in front itself, with its first
// letter as the face. An address that stands in another field of the mail is shown but cannot be chosen.
const AddressField = ({
	value,
	onValueChange,
	ariaLabel,
	sections,
	taken = [],
	max,
	placeholder,
}: AddressFieldProps) => {
	const [typed, setTyped] = useState('');
	const groups = typed.trim() ? buildSuggestionGroups(sections, typed, value, new Set(taken.map((other) => other.address))) : [];
	const isFull = max !== undefined && value.length >= max;

	return (
		<Combobox.Root
			items={groups}
			multiple
			filter={null}
			autoHighlight
			value={value}
			onValueChange={(chosen: AddressChoice[]) => {
				onValueChange(chosen);
				setTyped('');
			}}
			inputValue={typed}
			onInputValueChange={setTyped}
			itemToStringValue={(choice: AddressChoice) => choice.address}
			isItemEqualToValue={(choice: AddressChoice, other: AddressChoice) => choice.address === other.address}
		>
			<Combobox.Chips className="address-field">
				<Combobox.Value>
					{(chosen: AddressChoice[]) => chosen.map((choice) => (
						<Combobox.Chip
							key={choice.address}
							className="body is-small address-field-chip"
						>
							<Avatar
								name={choice.name ?? choice.address}
								size={24}
							/>
							<span className="address-field-chip-name">{choice.name ?? choice.address}</span>
							{choice.name && <span className="address-field-chip-address">{choice.address}</span>}
							<Combobox.ChipRemove
								render={(
									<Interactive
										className="address-field-chip-remove"
										ariaLabel={`${choice.name ?? choice.address} weghalen`}
									>
										<Icon name="close" />
									</Interactive>
								)}
							/>
						</Combobox.Chip>
					))}
				</Combobox.Value>
				{!isFull && (
					<Combobox.Input
						className="body is-small address-field-input"
						aria-label={ariaLabel}
						placeholder={value.length === 0 ? placeholder : undefined}
					/>
				)}
			</Combobox.Chips>
			<Combobox.Portal>
				<Combobox.Positioner
					className="address-field-suggestions"
					side="bottom"
					align="start"
					sideOffset={4}
				>
					<Combobox.Popup
						className="address-field-popup"
						data-colorset="white"
					>
						<Combobox.List>
							{(group: SuggestionGroup) => (
								<Combobox.Group
									key={group.value}
									items={group.items}
									className="address-field-section"
								>
									{group.value !== TYPED_GROUP && (
										<Combobox.GroupLabel className="body is-caption address-field-heading">
											{group.icon && <Icon name={group.icon} />}
											<MarkedText
												text={group.value}
												query={typed}
											/>
										</Combobox.GroupLabel>
									)}
									<Combobox.Collection>
										{(item: AddressChoice) => {
											const takenAt = taken.find((other) => other.address === item.address);

											return (
												<Combobox.Item
													key={item.address}
													value={item}
													disabled={takenAt !== undefined}
													className="address-field-suggestion"
												>
													<IconMark
														icon="at-sign"
														size="s"
														shape="square"
													/>
													<span className="address-field-suggestion-text">
														<span className="body is-small address-field-suggestion-address">
															<MarkedText
																text={item.address}
																query={typed}
															/>
														</span>
														{(takenAt || item.name) && (
															<span className="body is-caption address-field-suggestion-line">
																{[item.name, takenAt?.text].filter(Boolean).join(' · ')}
															</span>
														)}
													</span>
												</Combobox.Item>
											);
										}}
									</Combobox.Collection>
								</Combobox.Group>
							)}
						</Combobox.List>
						<p className="body is-caption address-field-hint">Of typ een volledig mailadres</p>
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	);
};

export default AddressField;
