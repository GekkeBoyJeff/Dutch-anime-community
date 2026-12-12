// BlockFields is the fields of the chosen block, on the right of the page editor: its name and what is in it on top,
// then its fields in groups ("Momenten", "Kop", "Vlak"), each drawn by its kind (a text, an address, a link, a photo,
// a list …).

import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { getMediaUrl } from '@/data/content/mediaPhotos';
import { moveItem, useDragOrder } from '@/hooks/useDragOrder';
import { classNames } from '@/lib/classNames';
import { getBlockDefinition } from '@/lib/content/blockDefinitions';
import { COLORSET_NAMES, SECTION_COLORSETS } from '@/lib/content/blockEditor';
import type { BlockField, BlockList, FieldSection } from '@/lib/content/blockEditor';
import { getItemLine, getItemSubline, formatBlockSummary } from '@/lib/content/blockLines';
import {
	isShown,
	getItemsAt,
	filterVisibleSections,
	getTextValue,
	getValueAt,
	copyWithValueAt,
	copyWithFieldValue,
	getWordsKey,
} from '@/lib/content/blockValues';
import { SAFE_LINK, findAddressProblem, findAnchorProblem, findNumberProblem, findRequiredPaths } from '@/lib/content/pageProblems';
import type { PageBlock } from '@/lib/content/pageVersion';
import Button from '@/materials/basics/Button/Button';
import Icon, { ICON_NAMES } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import type { Colorset } from '@/materials/basics/Section/Section';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import BlockEventField from '@/materials/dashboard/content/BlockEventField/BlockEventField';
import BlockImageField from '@/materials/dashboard/content/BlockImageField/BlockImageField';
import BlockTypedField from '@/materials/dashboard/content/BlockTypedField/BlockTypedField';
import PageEditorPanel from '@/materials/dashboard/content/PageEditorPanel/PageEditorPanel';
import PageEditorPanelGroup from '@/materials/dashboard/content/PageEditorPanelGroup/PageEditorPanelGroup';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A field asked for by its full path in the block's props: "heading.title", "moments.2.text" for a field of the third
// item of a list (which opens), "picker.tiers.1.benefits.0" for one line. count goes up with every request, so the
// same field can be asked for twice in a row. The page editor makes one after a click on a text or a photo in the page.
export type BlockFieldFocusRequest = {
	path: string;
	count: number;
};

export type BlockFieldsProps = {
	// The chosen block.
	block: PageBlock;
	// Whether the fields can be changed (edit access to "Inhoud").
	canEdit: boolean;
	// The ⋯ menu of the block, the same as in the list of blocks (empty for a block that cannot be arranged).
	menuItems: MenuItem[];
	// Called with the block's new props after every change, and the field it came from, so typing in one field is one
	// step for "Ongedaan maken".
	onChange: (props: PageBlock['props'], fieldPath: string) => void;
	// A field to bring into view, focus and mark for a moment, after a click on its text or photo in the preview (see
	// BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
};

// How long a field asked for stays marked, in milliseconds.
const FOCUS_MARK_TIME = 1200;

// What an empty address field shows, so the hint under every address need not say it.
const ADDRESS_PLACEHOLDER = '/agenda of https://…';

// "Bedrag" for the noun "bedrag": a word at the start of a line.
const capitalize = (word: string): string => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

type AddressFieldProps = {
	// The name above the field.
	label: string;
	// The line under the field that helps to fill it in. Defaults to none.
	hint?: string;
	// It must be filled in now (the words of a link are there); empty, it says requiredMessage. Defaults to false.
	isRequired?: boolean;
	// What it says when it is required and empty. Defaults to "Vul een adres in.".
	requiredMessage?: string;
	// The address in the field.
	value: string;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the address as it is typed.
	onChange: (value: string) => void;
};

// An address: a page of the site, a web page or an e-mail address, in the basic Field with a TextInput. What is wrong
// with it shows at once (findAddressProblem): the database refuses anything but a safe address, because a javascript:
// link would run code on the site, and the editor also wants a web address to be one.
const AddressField = ({
	label,
	hint,
	isRequired = false,
	requiredMessage = 'Vul een adres in.',
	value,
	disabled,
	onChange,
}: AddressFieldProps) => {
	let error = findAddressProblem(value);

	if (!error && isRequired && !value) {
		error = requiredMessage;
	}

	return (
		<Field
			label={label}
			description={hint}
			error={error}
			isInvalid={error !== undefined}
		>
			<TextInput
				size="compact"
				inputMode="url"
				placeholder={ADDRESS_PLACEHOLDER}
				value={value}
				disabled={disabled}
				onChange={(change) => onChange(change.target.value)}
			/>
		</Field>
	);
};

type AnchorFieldProps = {
	// The anchor field as the block's editor file describes it: its label, hint and whether it may be empty.
	field: BlockField & { kind: 'anchor' };
	// The anchor as typed, or empty for none.
	value: string;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new anchor, or undefined when the field is emptied.
	onChange: (value: string | undefined) => void;
};

// The anchor of a block or a part (see AnchorField): a short name, checked as it is typed, as "Ter goedkeuring" does.
const AnchorField = ({
	field,
	value,
	disabled,
	onChange,
}: AnchorFieldProps) => {
	const error = findAnchorProblem(value, field.isRequired);

	return (
		<Field
			label={field.label}
			description={field.hint}
			error={error}
			isInvalid={error !== undefined}
		>
			<TextInput
				size="compact"
				value={value}
				disabled={disabled}
				onChange={(change) => onChange(change.target.value === '' ? undefined : change.target.value)}
			/>
		</Field>
	);
};

type LinkFieldProps = {
	// The link field as the block's editor file describes it: its label, hint, most characters and words key.
	field: BlockField & { kind: 'link' };
	// The field's path in the block's props, so a click on its words in the page opens it ("action").
	fullPath: string;
	// The link as stored: { value, url }, maybe with its look and icon.
	value: unknown;
	// Whether the fields are locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for: when it is in this link, the link opens (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// The head of the field's group already says its name ("Knop" under "Knop"), so it is only read out. Defaults to
	// false.
	isLabelHidden?: boolean;
	// Called with the new link, or undefined when both its words and its address are emptied.
	onChange: (value: unknown) => void;
};

// A button or a text link: its name, then one row with its words and where it leads ("Bekijk de agenda", "Naar
// /agenda"). The row opens to its words and its address one under the other, and closes again with the same row or
// "Inklappen", like an item of a list. Emptying both takes the link away; a look or an icon it has stays, and then both
// are asked for. One without the other is asked for at once, as "Ter goedkeuring" does, so such a link opens by itself.
const LinkField = ({
	field,
	fullPath,
	value,
	disabled,
	focusRequest,
	isLabelHidden = false,
	onChange,
}: LinkFieldProps) => {
	const wordsKey = getWordsKey(field);
	const words = getTextValue(getValueAt(value, wordsKey));
	const address = getTextValue(getValueAt(value, 'url'));
	// The link is there (as an object), maybe without its words or its address.
	const hasLink = value !== undefined;
	const [isOpen, setIsOpen] = useState(hasLink && (!words || !address));
	// The request that last opened it, so each request opens it once and it can then be closed (see ListField).
	const [openedFor, setOpenedFor] = useState<number>();

	if (focusRequest && focusRequest.count !== openedFor && (focusRequest.path === fullPath || focusRequest.path.startsWith(`${fullPath}.`))) {
		setOpenedFor(focusRequest.count);
		setIsOpen(true);
	}

	const handleChange = (key: string, text: string) => {
		const link = copyWithValueAt(value ?? {}, key, text === '' ? undefined : text) as Record<string, unknown>;

		onChange(Object.keys(link).length === 0 ? undefined : link);
	};

	return (
		<div
			className="block-fields-link"
			role="group"
			// The group carries the name for a screen reader, so the name shown above the row is not read twice.
			aria-label={field.label}
		>
			{!isLabelHidden && (
				<span
					className="block-fields-label"
					aria-hidden="true"
				>
					{field.label}
				</span>
			)}
			<div className={classNames('block-fields-disclosure', isOpen && 'is-open')}>
				<div className="block-fields-disclosure-head">
					<Interactive
						className="block-fields-disclosure-toggle"
						ariaExpanded={isOpen}
						onClick={() => setIsOpen(!isOpen)}
					>
						<span className="block-fields-disclosure-text">
							<span className="block-fields-disclosure-line">{words || 'Nog leeg'}</span>
							{address && <span className="block-fields-disclosure-subline">{`Naar ${address}`}</span>}
						</span>
						<Icon name="chevron-down" />
					</Interactive>
				</div>
				{isOpen && (
					<div className="block-fields-disclosure-body">
						<BlockTypedField
							label="Tekst"
							max={field.max}
							hint={field.hint}
							isRequired={hasLink}
							requiredMessage={address ? 'Vul ook de tekst in, of maak het adres leeg.' : 'Vul de tekst in.'}
							value={words}
							disabled={disabled}
							onChange={(text) => handleChange(wordsKey, text)}
						/>
						<AddressField
							label="Naar"
							isRequired={hasLink}
							requiredMessage={words ? 'Vul ook het adres in, of maak de tekst leeg.' : 'Vul het adres in.'}
							value={address}
							disabled={disabled}
							onChange={(text) => handleChange('url', text)}
						/>
						<span className="block-fields-disclosure-actions">
							<Button
								variant="text"
								value="Inklappen"
								onClick={() => setIsOpen(false)}
							/>
						</span>
					</div>
				)}
			</div>
		</div>
	);
};

type NumberInputProps = {
	// The number field as the block's editor file describes it: its label, hint, min, max and step.
	field: BlockField & { kind: 'number' };
	// The stored value; anything but a number shows as an empty field.
	value: unknown;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new number, or undefined when the field is emptied.
	onChange: (value: number | undefined) => void;
};

// A number between the field's min and max in the basic NumberField, typed the Dutch way ("7,50"). An amount in euros
// shows as one, without the − and + buttons. A number out of range, or with a comma where a whole number is asked,
// says so at once (findNumberProblem).
const NumberInput = ({
	field,
	value,
	disabled,
	onChange,
}: NumberInputProps) => {
	const error = findNumberProblem(field, value);

	return (
		<Field
			label={field.label}
			description={field.hint}
			error={error}
			isInvalid={error !== undefined}
		>
			<NumberField
				size="compact"
				value={typeof value === 'number' ? value : null}
				min={field.min}
				max={field.max}
				step={field.step}
				isMoney={field.isEuros}
				disabled={disabled}
				onValueChange={(number) => onChange(number ?? undefined)}
			/>
		</Field>
	);
};

type IconFieldProps = {
	// The icon field as the block's editor file describes it: its label and hint.
	field: BlockField & { kind: 'icon' };
	// The name of the chosen icon, or empty for none.
	value: string;
	// Whether the list is locked, for someone who may only read.
	disabled: boolean;
	// Called with the chosen icon, or undefined for "Geen".
	onChange: (value: string | undefined) => void;
};

// The value of "Geen" among the icons: every option of a Select needs a value, and this one takes the icon away.
const NO_ICON = 'none';

// An icon out of the design system's whole set: a list that shows every icon beside its name, with "Geen" first.
const IconField = ({
	field,
	value,
	disabled,
	onChange,
}: IconFieldProps) => {
	return (
		<Field
			label={field.label}
			description={field.hint}
		>
			<Select
				size="compact"
				items={[
					{
						value: NO_ICON,
						label: 'Geen',
					},
					...ICON_NAMES.map((name) => ({
						value: name,
						label: name,
						icon: name,
					})),
				]}
				value={value || NO_ICON}
				disabled={disabled}
				onValueChange={(choice) => onChange(choice && choice !== NO_ICON ? choice : undefined)}
			/>
		</Field>
	);
};

type ColorsetFieldProps = {
	// The chosen colorset, or empty for the colour the block has itself.
	value: string;
	// Whether the swatches are locked, for someone who may only read.
	disabled: boolean;
	// Called with the colorset, or undefined for "Standaard".
	onChange: (value: string | undefined) => void;
};

// The choices of "Vlak": "Standaard" (empty), then the five colorsets.
const COLORSET_CHOICES: (Colorset | '')[] = ['', ...SECTION_COLORSETS];

// "Vlak": the colour set of the block's section on the site, as a row of swatches that each show the colour they give
// (the swatch takes its colorset's own background), with "Standaard" first: the colour the block has itself.
const ColorsetField = ({
	value,
	disabled,
	onChange,
}: ColorsetFieldProps) => {
	return (
		<div
			className="block-fields-swatches"
			role="group"
			aria-label="Vlak"
		>
			{COLORSET_CHOICES.map((colorset) => (
				<Interactive
					key={colorset || 'own'}
					ariaPressed={value === colorset}
					disabled={disabled}
					onClick={() => onChange(colorset || undefined)}
				>
					<span
						className={classNames('block-fields-swatch-color', !colorset && 'is-own')}
						data-colorset={colorset || undefined}
					/>
					{colorset ? COLORSET_NAMES[colorset] : 'Standaard'}
				</Interactive>
			))}
		</div>
	);
};

type FocusFieldProps = {
	// The name above the field.
	label: string;
	// The line under the field that helps to fill it in. Defaults to none.
	hint?: string;
	// The photo the point is on; without a photo the field shows nothing.
	src: string;
	// The point as a CSS object-position, "50% 30%"; empty is the middle.
	value: string;
	// Whether the point is locked, for someone who may only read.
	disabled: boolean;
	// Called with the new point, as "50% 30%".
	onChange: (value: string) => void;
};

// How far an arrow key moves the point, in percent.
const FOCUS_STEP = 5;

// Where each arrow key moves the point: in percent to the right and down.
const FOCUS_MOVES: Record<string, [number, number]> = {
	ArrowLeft: [-FOCUS_STEP, 0],
	ArrowRight: [FOCUS_STEP, 0],
	ArrowUp: [0, -FOCUS_STEP],
	ArrowDown: [0, FOCUS_STEP],
};

// The point of a stored object-position ("50% 30%"), in percent from the left and from the top; the middle when it is
// empty.
const parseFocusPoint = (value: string): [number, number] => {
	const numbers = value.split(' ').map((part) => Number.parseFloat(part));
	const [x = 50, y = 50] = numbers.filter(Number.isFinite);

	return [x, y];
};

// A percentage between 0 and 100, rounded.
const clampPercent = (number: number): number => Math.round(Math.min(100, Math.max(0, number)));

// The point of a photo that stays in view when the site crops it: the photo with a dot on it. Drag or tap the dot to
// where it must stay, or move it with the arrow keys. It is the photo's object-position on the site.
const FocusField = ({
	label,
	hint,
	src,
	value,
	disabled,
	onChange,
}: FocusFieldProps) => {
	if (!src) {
		return null;
	}

	const [x, y] = parseFocusPoint(value);

	const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
		if (disabled || (event.type === 'pointermove' && event.buttons === 0)) {
			return;
		}

		const box = event.currentTarget.getBoundingClientRect();

		onChange(`${clampPercent(((event.clientX - box.left) / box.width) * 100)}% ${clampPercent(((event.clientY - box.top) / box.height) * 100)}%`);
	};

	const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
		const move = FOCUS_MOVES[event.key];

		if (!move) {
			return;
		}

		event.preventDefault();
		onChange(`${clampPercent(x + move[0])}% ${clampPercent(y + move[1])}%`);
	};
	return (
		<Field
			label={label}
			description={hint}
		>
			<div
				className="block-fields-focus"
				onPointerDown={handlePointer}
				onPointerMove={handlePointer}
			>
				<Media
					src={src}
					alt=""
					ratio="16by10"
					crop="50% 50%"
				/>
				<Interactive
					ariaLabel={`Wat in beeld blijft: ${x}% van links, ${y}% van boven. Verplaats met de pijltjes.`}
					disabled={disabled}
					onKeyDown={handleKey}
					// The place of the dot is the value itself; no class can know it.
					style={{
						insetInlineStart: `${x}%`,
						insetBlockStart: `${y}%`,
					}}
				/>
			</div>
		</Field>
	);
};

type ChoiceInputProps = {
	// The choice field as the block's editor file describes it: its label, choices and default.
	field: BlockField & { kind: 'choice' };
	// The stored choice; not set means the field's default.
	value: unknown;
	// Whether the choices are locked, for someone who may only read.
	disabled: boolean;
	// Called with the chosen value, or undefined for an option without one ("Geen").
	onChange: (value: string | undefined) => void;
};

// A choice out of a few: the dashboard's SegmentedControl, in which every option is a wide button to press, going on to
// a second line where the panel is too narrow; with isDropdown a Select under the field's name instead. Not set means
// its default; an option without a value ("Geen") takes the prop away.
const ChoiceInput = ({
	field,
	value,
	disabled,
	onChange,
}: ChoiceInputProps) => {
	const chosen = getTextValue(value) || field.defaultValue || '';

	if (field.isDropdown) {
		return (
			<Field label={field.label}>
				<Select
					size="compact"
					items={field.items}
					value={chosen}
					disabled={disabled}
					onValueChange={(choice) => onChange(choice || undefined)}
				/>
			</Field>
		);
	}

	return (
		<SegmentedControl
			size="compact"
			ariaLabel={field.label}
			items={field.items.map((option) => ({
				value: option.value,
				label: option.label,
			}))}
			value={chosen}
			disabled={disabled}
			onValueChange={(choice) => onChange(choice || undefined)}
		/>
	);
};

type LinesFieldProps = {
	// The lines field as the block's editor file describes it: its label, hint, noun and most characters.
	field: BlockField & { kind: 'lines' };
	// The path of the lines in the block's props; a line is this path and its number from 0.
	fullPath: string;
	// The stored lines; anything but a list shows as no lines.
	value: unknown;
	// Whether the lines are locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for, to mark its line (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// The name above the lines is only read out, not shown, because the head of their group already says it ("Feiten"
	// under "Feiten"). Defaults to false.
	isLabelHidden?: boolean;
	// Called with all lines after a line is typed in, added, removed or moved.
	onChange: (value: string[]) => void;
};

// What is wrong with one line, or nothing: empty, or longer than the most characters it may hold.
const findLineProblem = (line: string, max: number | undefined): string | undefined => {
	if (!line.trim()) {
		return 'Leeg: vul hem in of haal hem weg.';
	}

	if (max !== undefined && line.length > max) {
		return `Te lang: ${line.length} tekens, hooguit ${max}.`;
	}

	return undefined;
};

// A few short lines, each typed (what you get with an amount, what a person is responsible for): added, removed and
// dragged into an order by their handle. Each line is a basic Field with a TextInput, which says at once when it is too
// long or left empty.
const LinesField = ({
	field,
	fullPath,
	value,
	disabled,
	focusRequest,
	isLabelHidden = false,
	onChange,
}: LinesFieldProps) => {
	const lines = Array.isArray(value) ? value.map(getTextValue) : [];
	const drag = useDragOrder({
		onMove: (from, to) => onChange(moveItem(lines, from, to)),
	});
	const noun = capitalize(field.noun[0]);

	return (
		<div className="block-fields-lines-field">
			<FieldSet
				legend={field.label}
				size="compact"
				isLegendHidden={isLabelHidden}
			>
				{field.hint && <p className="body is-small block-fields-hint">{field.hint}</p>}
				<ol className="block-fields-lines">
					{lines.map((line, index) => {
						const problem = findLineProblem(line, field.max);

						return (
							<li
								// Lines have no id of their own; their place in the list is what the inputs change.
								key={index}
								ref={drag.getRowRef(index)}
								style={drag.getRowStyle(index)}
								data-field-path={`${fullPath}.${index}`}
								className={classNames(
									'block-fields-line',
									focusRequest?.path === `${fullPath}.${index}` && 'is-flashed',
									drag.draggedIndex === index && 'is-dragging',
								)}
							>
								{!disabled && (
									<Interactive
										className="block-fields-grip"
										icon="grip"
										ariaLabel={`${noun} ${index + 1} verplaatsen met de pijltjes`}
										{...drag.getHandleProps(index, lines.length)}
									/>
								)}
								<span className="block-fields-line-field">
									<Field
										error={problem}
										isInvalid={problem !== undefined}
									>
										<TextInput
											size="compact"
											aria-label={`${noun} ${index + 1}`}
											value={line}
											disabled={disabled}
											onChange={(change) => onChange(lines.with(index, change.target.value))}
										/>
									</Field>
								</span>
								{!disabled && (
									<Interactive
										className="block-fields-line-remove"
										icon="close"
										ariaLabel={`${noun} ${index + 1} weghalen`}
										onClick={() => onChange(lines.toSpliced(index, 1))}
									/>
								)}
							</li>
						);
					})}
				</ol>
				{!disabled && (
					<Button
						variant="dashed"
						size="compact"
						icon="plus"
						iconPosition="start"
						value={`${noun} toevoegen`}
						isWide
						onClick={() => onChange([...lines, ''])}
					/>
				)}
			</FieldSet>
		</div>
	);
};

// A new item for a list: a copy of the last one with its words, numbers, photos and links emptied, so it has the same
// shape (the rank of a team card, the icon of a point, the look of a button). A choice or a switch keeps the last
// one's, so a new story stands where the last one stood. An icon field starts again at its startValue (an arrow on a
// new button). A list inside it keeps one emptied item, so there is a first
// one to fill in. An item with an id (a question) gets a new one, because the site uses it as a key; so does an anchor
// (a part of the privacy statement), which must differ from the others for its link to jump to it.
const createListItem = (fields: BlockField[], last: unknown): unknown => {
	let item: unknown = structuredClone(last ?? {});

	for (const itemField of fields) {
		if (itemField.kind === 'choice' || itemField.kind === 'toggle') {
			continue;
		}

		if (itemField.kind === 'link') {
			item = copyWithValueAt(copyWithValueAt(item, `${itemField.path}.${getWordsKey(itemField)}`, undefined), `${itemField.path}.url`, undefined);
		} else if (itemField.kind === 'list') {
			const [first] = getItemsAt(item, itemField.path);

			item = copyWithValueAt(item, itemField.path, first === undefined ? [] : [createListItem(itemField.fields, first)]);
		} else if (itemField.kind === 'lines') {
			item = copyWithValueAt(item, itemField.path, []);
		} else if (itemField.kind === 'anchor') {
			item = copyWithValueAt(item, itemField.path, crypto.randomUUID());
		} else if (itemField.kind === 'icon') {
			item = copyWithValueAt(item, itemField.path, itemField.startValue);
		} else {
			item = copyWithValueAt(item, itemField.path, undefined);
		}
	}

	if (item !== null && typeof item === 'object' && 'id' in item) {
		item = copyWithValueAt(item, 'id', crypto.randomUUID());
	}

	return item;
};

type FieldLegendProps = {
	// The field's name, shown over it. Defaults to none: the field stands on its own.
	legend?: string;
	// The field.
	children: ReactNode;
};

// A field with its name over it in a FieldSet, when it has a name to show there; otherwise the field on its own.
const FieldLegend = ({
	legend,
	children,
}: FieldLegendProps) => {
	if (!legend) {
		return children;
	}

	return (
		<FieldSet
			legend={legend}
			size="compact"
		>
			{children}
		</FieldSet>
	);
};

// The place of the item a field that is asked for stands in ("moments.2.text" asks for item 2 of "moments"), or none
// when the path names no item of this list.
const findRequestedItem = (path: string, fullPath: string, count: number): number | undefined => {
	const [place = ''] = path.slice(fullPath.length + 1).split('.');

	if (!/^\d+$/.test(place) || Number(place) >= count) {
		return undefined;
	}

	return Number(place);
};

// What the row of a list item shows: a short first field ("4.500+", "2019") in a tag, the line and second line that
// name the item from its other fields, and in a list of buttons (its items have a "Soort" at variant) the look and the
// icon of the button as the block gives it on the site.
const describeListItem = (list: BlockList, item: unknown) => {
	const [firstField] = list.fields;
	const isShortFirst = firstField?.kind === 'text' && (firstField.max ?? 99) <= 12;
	const variantField = list.fields.find((itemField) => itemField.kind === 'choice' && itemField.path === 'variant');
	// The look of a button that sets none.
	const defaultVariant = variantField?.kind === 'choice' ? variantField.defaultValue : undefined;
	// What names the item, and its second line, from the fields after a short first one.
	const namedBy = isShortFirst
		? {
			...list,
			fields: list.fields.slice(1),
		}
		: list;

	return {
		isButton: variantField !== undefined,
		tag: isShortFirst ? getTextValue(getValueAt(item, firstField.path)) : '',
		line: getItemLine(namedBy, item),
		subline: getItemSubline(namedBy, item),
		variant: getTextValue(getValueAt(item, 'variant')) || defaultVariant || 'primary',
		buttonIcon: ICON_NAMES.find((name) => name === getValueAt(item, 'icon')),
	};
};

type ListItemBodyProps = {
	// The list field as the block's editor file describes it: its item fields.
	list: BlockList;
	// The open item.
	item: unknown;
	// The path of the item in the block's props: "moments.2".
	itemPath: string;
	// Whether the fields are locked, for someone who may only read.
	disabled: boolean;
	// Whether "Weghalen" shows: the list can be arranged.
	canRemove: boolean;
	// The field being asked for, passed on to the item's fields. Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with the item after one of its fields changed.
	onChange: (item: unknown) => void;
	// Called by "Weghalen".
	onRemove: () => void;
	// Called by "Inklappen".
	onClose: () => void;
};

// The fields of an open list item, each with its name, then "Weghalen" and "Inklappen".
const ListItemBody = ({
	list,
	item,
	itemPath,
	disabled,
	canRemove,
	focusRequest,
	onChange,
	onRemove,
	onClose,
}: ListItemBodyProps) => {
	return (
		<div className="block-fields-disclosure-body">
			{list.fields.filter((itemField) => isShown(itemField.onlyFor, item)).map((itemField) => (
				<FieldSlot
					key={itemField.path}
					fullPath={`${itemPath}.${itemField.path}`}
					focusRequest={focusRequest}
				>
					<FieldInput
						field={itemField}
						fullPath={`${itemPath}.${itemField.path}`}
						holder={item}
						disabled={disabled}
						isRequired={findRequiredPaths(list.fields, item).includes(itemField.path)}
						focusRequest={focusRequest}
						hasLegend
						onChange={(value) => onChange(copyWithFieldValue(item, itemField, value))}
					/>
				</FieldSlot>
			))}
			<span className="block-fields-disclosure-actions">
				{canRemove && (
					<Button
						variant="text-danger"
						value="Weghalen"
						className="block-fields-remove"
						onClick={onRemove}
					/>
				)}
				<Button
					variant="text"
					value="Inklappen"
					onClick={onClose}
				/>
			</span>
		</div>
	);
};

type ListFieldProps = {
	// The list field as the block's editor file describes it: its item fields, noun, most items and whether it is fixed.
	list: BlockList;
	// The path of the list in the block's props: "moments", or "groups.0.cons" for a list inside an item.
	fullPath: string;
	// The stored items of the list.
	items: unknown[];
	// Whether the list is locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for: the item it is in opens (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with all items after an item is changed, added, removed or moved.
	onChange: (items: unknown[]) => void;
};

// A list in a block: one row per item that opens to all its fields, one item open at a time, closed again with the same
// row or "Inklappen"; dragged anywhere on that row (on a touch screen by its handle, so the panel still scrolls), taken
// out with "Weghalen". The handle shows under the pointer and moves the item with the arrow keys. A new item opens
// at once. The items of a fixed list are only changed. A row names its item; a short first field ("4.500+", "2019")
// stands in a tag before it. A list of buttons shows each one as a small copy of its look and icon on the site, with
// where it leads beside it.
const ListField = ({
	list,
	fullPath,
	items,
	disabled,
	focusRequest,
	onChange,
}: ListFieldProps) => {
	const [openIndex, setOpenIndex] = useState<number>();
	// The request that last opened an item, so each request opens its item once and the item can then be closed.
	const [openedFor, setOpenedFor] = useState<number>();

	// A field asked for in an item of this list opens that item. Done while rendering, so a list inside that item opens
	// in the same pass and the field is there when BlockFields looks for it. React allows setting state while rendering
	// when a check stops it from repeating (here openedFor); it then renders again at once.
	if (focusRequest && focusRequest.count !== openedFor && focusRequest.path.startsWith(`${fullPath}.`)) {
		const requested = findRequestedItem(focusRequest.path, fullPath, items.length);

		setOpenedFor(focusRequest.count);

		if (requested !== undefined) {
			setOpenIndex(requested);
		}
	}
	const drag = useDragOrder({
		onMove: (from, to) => {
			onChange(moveItem(items, from, to));
			setOpenIndex(undefined);
		},
	});
	const canArrange = !disabled && !list.isFixed;
	const isFull = list.maxItems !== undefined && items.length >= list.maxItems;
	const isOverFull = list.maxItems !== undefined && items.length > list.maxItems;
	const noun = capitalize(list.noun[0]);

	return (
		<div className="block-fields-list">
			<ol className="block-fields-items">
				{items.map((item, index) => {
					const isOpen = index === openIndex;
					const row = describeListItem(list, item);

					return (
						<li
							// Items have no id of their own; their place in the list is what the fields change.
							key={index}
							ref={drag.getRowRef(index)}
							style={drag.getRowStyle(index)}
							className={classNames(
								'block-fields-disclosure',
								'block-fields-item',
								isOpen && 'is-open',
								canArrange && 'is-draggable',
								drag.draggedIndex === index && 'is-dragging',
							)}
						>
							<div
								className="block-fields-disclosure-head"
								{...(canArrange ? drag.getPointerProps(index, items.length) : {})}
							>
								{canArrange && (
									<Interactive
										className="block-fields-grip"
										icon="grip"
										ariaLabel={`${noun} ${index + 1} verplaatsen met de pijltjes`}
										{...drag.getKeyProps(index, items.length)}
									/>
								)}
								<Interactive
									className="block-fields-disclosure-toggle"
									ariaExpanded={isOpen}
									onClick={() => setOpenIndex(isOpen ? undefined : index)}
								>
									{row.isButton && (
										<span className={classNames('block-fields-item-button', `is-${row.variant}`)}>
											{row.line || 'Nog leeg'}
											{row.buttonIcon && <Icon name={row.buttonIcon} />}
										</span>
									)}
									{!row.isButton && row.tag && <span className="block-fields-item-tag">{row.tag}</span>}
									<span className="block-fields-disclosure-text">
										{!row.isButton && <span className="block-fields-disclosure-line">{row.line || 'Nog leeg'}</span>}
										{row.subline && <span className="block-fields-disclosure-subline">{row.subline}</span>}
									</span>
									<Icon name="chevron-down" />
								</Interactive>
							</div>
							{isOpen && (
								<ListItemBody
									list={list}
									item={item}
									itemPath={`${fullPath}.${index}`}
									disabled={disabled}
									canRemove={canArrange}
									focusRequest={focusRequest}
									onChange={(changed) => onChange(items.with(index, changed))}
									onRemove={() => {
										onChange(items.toSpliced(index, 1));
										setOpenIndex(undefined);
									}}
									onClose={() => setOpenIndex(undefined)}
								/>
							)}
						</li>
					);
				})}
			</ol>
			{canArrange && !isFull && (
				<Button
					variant="dashed"
					size="compact"
					icon="plus"
					iconPosition="start"
					value={`${noun} toevoegen`}
					isWide
					onClick={() => {
						onChange([...items, createListItem(list.fields, items.at(-1))]);
						setOpenIndex(items.length);
					}}
				/>
			)}
			{list.maxItems !== undefined && (
				<p className={classNames('body is-small block-fields-list-note', isOverFull && 'is-invalid')}>
					{isOverFull
						? `Te veel: hooguit ${list.maxItems} ${list.noun[1]}. Haal er ${items.length - list.maxItems} weg.`
						: `Hooguit ${list.maxItems} ${list.noun[1]}.`}
				</p>
			)}
		</div>
	);
};

type FieldInputProps = {
	// The field as the block's editor file describes it; its kind decides what is drawn.
	field: BlockField;
	// The field's path in the block's props, with the place of the items it is in: "moments.2.text".
	fullPath: string;
	// What the field's path is read from: the block's props, or an item of a list.
	holder: unknown;
	// Whether the field is locked, for someone who may only read.
	disabled: boolean;
	// It must be filled in now: the description of a photo that is set (findRequiredPaths). Defaults to false.
	isRequired?: boolean;
	// The field being asked for, passed on to lists and lines (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// A choice of buttons or a list draws its name over it, as in an open list item, which can hold more than one
	// (where a story stands on the phone, the tablet and the computer). Defaults to false: a group's title names it.
	hasLegend?: boolean;
	// The head of the field's group already says its name ("Foto" under "Foto"), so a photo, a link or a few lines leave
	// their own name out. Defaults to false.
	isLabelHidden?: boolean;
	// Called with the new value at the field's path; undefined takes it out.
	onChange: (value: unknown) => void;
};

// One field of a block or of a list item, by its kind. An emptied text is taken out, so the block does what it does
// without it (a button without a shorter phone text shows its normal text).
const FieldInput = ({
	field,
	fullPath,
	holder,
	disabled,
	isRequired = false,
	focusRequest,
	hasLegend = false,
	isLabelHidden = false,
	onChange,
}: FieldInputProps) => {
	const value = getValueAt(holder, field.path);

	if (field.kind === 'text' || field.kind === 'textarea') {
		return (
			<BlockTypedField
				label={field.label}
				max={field.max}
				hint={field.hint}
				isMultiline={field.kind === 'textarea'}
				isRequired={isRequired}
				requiredMessage="Nodig: beschrijf de foto voor wie hem niet ziet."
				value={getTextValue(value)}
				disabled={disabled}
				onChange={(text) => onChange(text === '' ? undefined : text)}
			/>
		);
	}

	if (field.kind === 'number') {
		return (
			<NumberInput
				field={field}
				value={value}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'address') {
		return (
			<AddressField
				label={field.label}
				hint={field.hint}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={(text) => onChange(text === '' ? undefined : text)}
			/>
		);
	}

	if (field.kind === 'anchor') {
		return (
			<AnchorField
				field={field}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'event') {
		return (
			<BlockEventField
				label={field.label}
				hint={field.hint}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'link') {
		return (
			<LinkField
				field={field}
				fullPath={fullPath}
				focusRequest={focusRequest}
				value={value}
				disabled={disabled}
				isLabelHidden={isLabelHidden}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'image') {
		// The block stores the photo's address, and only one a link may point to.
		const handleImageChange = (path: string | undefined) => {
			if (path === undefined) {
				onChange(undefined);
				return;
			}

			const url = getMediaUrl(path);

			if (SAFE_LINK.test(url)) {
				onChange(url);
			}
		};

		return (
			<BlockImageField
				label={isLabelHidden ? undefined : field.label}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={handleImageChange}
			/>
		);
	}

	if (field.kind === 'focus') {
		return (
			<FocusField
				label={field.label}
				hint={field.hint}
				src={getTextValue(getValueAt(holder, field.srcPath))}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'toggle') {
		const isOn = value === undefined ? field.isOnByDefault === true : value === true;

		return (
			<Switch
				size="compact"
				label={field.label}
				description={field.hint}
				checked={isOn}
				disabled={disabled}
				onCheckedChange={onChange}
			/>
		);
	}

	if (field.kind === 'choice') {
		const listItems = field.itemsPath === undefined
			? []
			: getItemsAt(holder, field.itemsPath).map((item) => ({
				value: getTextValue(getValueAt(item, 'value')),
				label: getTextValue(getValueAt(item, 'label')),
			}));

		// A choice as a list that opens carries its own name.
		return (
			<FieldLegend legend={hasLegend && !field.isDropdown ? field.label : undefined}>
				<ChoiceInput
					field={{
						...field,
						items: [...field.items, ...listItems],
					}}
					value={value}
					disabled={disabled}
					onChange={onChange}
				/>
			</FieldLegend>
		);
	}

	if (field.kind === 'icon') {
		return (
			<IconField
				field={field}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'colorset') {
		return (
			<ColorsetField
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'lines') {
		return (
			<LinesField
				field={field}
				fullPath={fullPath}
				value={value}
				disabled={disabled}
				focusRequest={focusRequest}
				isLabelHidden={isLabelHidden}
				onChange={onChange}
			/>
		);
	}

	if (field.kind !== 'list') {
		return null;
	}

	// A list inside an item (the cons of a kind of con) gets its name above it, like the other fields of the item.
	return (
		<FieldLegend legend={hasLegend ? field.label : undefined}>
			<ListField
				list={field}
				fullPath={fullPath}
				items={Array.isArray(value) ? value : []}
				disabled={disabled}
				focusRequest={focusRequest}
				onChange={onChange}
			/>
		</FieldLegend>
	);
};

type FieldSlotProps = {
	// The field's full path in the block's props, which names the slot.
	fullPath: string;
	// The field being asked for: when it is this one, the slot gets a ring. Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// The field itself.
	children: ReactNode;
};

// The place of one field in the panel, named by its full path, so BlockFields can find the field that is asked for;
// that field is marked with a ring for a moment.
const FieldSlot = ({
	fullPath,
	focusRequest,
	children,
}: FieldSlotProps) => {
	return (
		<div
			data-field-path={fullPath}
			className={classNames('block-fields-field', focusRequest?.path === fullPath && 'is-flashed')}
		>
			{children}
		</div>
	);
};

type BlockFieldsSectionProps = {
	// The group as the block's editor file describes it: its title, a line and its fields.
	section: FieldSection;
	// The chosen block, whose props the fields read and change.
	block: PageBlock;
	// Whether the fields are locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for now (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with the block's new props and the path of the field they came from.
	onChange: (props: PageBlock['props'], fieldPath: string) => void;
};

// One group of the block's fields under its title: each field that does something for this block, in its slot. A
// photo, a link or a few lines whose name the group's title already says leave their own name out.
const BlockFieldsSection = ({
	section,
	block,
	disabled,
	focusRequest,
	onChange,
}: BlockFieldsSectionProps) => {
	return (
		<PageEditorPanelGroup
			title={section.title}
			text={section.text}
		>
			{section.fields.filter((blockField) => isShown(blockField.onlyFor, block.props)).map((blockField) => (
				<FieldSlot
					key={blockField.path}
					fullPath={blockField.path}
					focusRequest={focusRequest}
				>
					<FieldInput
						field={blockField}
						fullPath={blockField.path}
						holder={block.props}
						disabled={disabled}
						isRequired={findRequiredPaths(section.fields, block.props).includes(blockField.path)}
						focusRequest={focusRequest}
						isLabelHidden={'label' in blockField && blockField.label === section.title}
						onChange={(value) => onChange(copyWithFieldValue(block.props, blockField, value), blockField.path)}
					/>
				</FieldSlot>
			))}
		</PageEditorPanelGroup>
	);
};

// The head has the same ⋯ menu as in the list. Everything is a field of the block: nothing on the page is free-form. A
// group or field that does nothing for this block (the photo of a header with the house rules) is left out; a block
// without fields says where its content comes from.
const BlockFields = ({
	block,
	canEdit,
	menuItems,
	onChange,
	focusRequest,
}: BlockFieldsProps) => {
	const definition = getBlockDefinition(block);
	const sections = filterVisibleSections(definition, block.props);
	const panel = useRef<HTMLElement>(null);
	// The last request that was handled. A request that was there when the block was chosen is an old one.
	const [handledCount, setHandledCount] = useState(focusRequest?.count);
	const activeRequest = focusRequest && focusRequest.count !== handledCount ? focusRequest : undefined;

	// A new request: the lists have opened the item it is in while rendering; now the field is brought into view, gets
	// the focus and stays marked for a moment. A path that is not there does nothing.
	useEffect(() => {
		if (!activeRequest) {
			return undefined;
		}

		const slot = panel.current?.querySelector(`[data-field-path="${CSS.escape(activeRequest.path)}"]`);
		// The place to type comes first: a line starts with its drag handle, a button. A photo field has only a button.
		const control = slot?.querySelector<HTMLElement>('input, textarea') ?? slot?.querySelector<HTMLElement>('button');

		slot?.scrollIntoView({
			block: 'nearest',
			behavior: 'smooth',
		});
		control?.focus({ preventScroll: true });

		const timer = window.setTimeout(() => setHandledCount(activeRequest.count), FOCUS_MARK_TIME);

		return () => window.clearTimeout(timer);
	}, [activeRequest]);

	return (
		<PageEditorPanel
			ref={panel}
			tile={{ definition }}
			title={definition.label}
			text={formatBlockSummary(block)}
			ariaLabel={`Velden van ${definition.label}`}
			menuItems={canEdit ? menuItems : undefined}
			note={definition.sections.length === 0 ? 'Dit blok haalt zijn inhoud ergens anders vandaan.' : undefined}
			className="block-fields"
		>
			{sections.map((section) => (
				<BlockFieldsSection
					key={section.title}
					section={section}
					block={block}
					disabled={!canEdit}
					focusRequest={activeRequest}
					onChange={onChange}
				/>
			))}
		</PageEditorPanel>
	);
};

export default BlockFields;
