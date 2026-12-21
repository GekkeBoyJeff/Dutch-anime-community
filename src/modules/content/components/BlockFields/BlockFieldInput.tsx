// One field of a block or of a list item, by its kind. An emptied text is taken out, so the block does what it does
// without it (a button without a shorter phone text shows its normal text).


import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Switch from '@/materials/forms/Switch/Switch';
import BlockEventField from '@/modules/content/components/BlockEventField/BlockEventField';
import BlockImageField from '@/modules/content/components/BlockImageField/BlockImageField';
import BlockTypedField from '@/modules/content/components/BlockTypedField/BlockTypedField';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { getItemsAt, getTextValue, getValueAt } from '@/modules/content/lib/blockValues';
import { SAFE_LINK } from '@/modules/content/lib/pageProblems';

import BlockAddressField from './BlockAddressField';
import BlockAnchorField from './BlockAnchorField';
import BlockChoiceField from './BlockChoiceField';
import BlockColorsetField from './BlockColorsetField';
import type { BlockFieldFocusRequest } from './BlockFields';
import BlockFocusField from './BlockFocusField';
import BlockIconField from './BlockIconField';
import BlockLinesField from './BlockLinesField';
import BlockLinkField from './BlockLinkField';
import BlockListField, { FieldLegend } from './BlockListField';
import BlockNumberField from './BlockNumberField';

type BlockFieldInputProps = {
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

const BlockFieldInput = ({
	field,
	fullPath,
	holder,
	disabled,
	isRequired = false,
	focusRequest,
	hasLegend = false,
	isLabelHidden = false,
	onChange,
}: BlockFieldInputProps) => {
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
			<BlockNumberField
				field={field}
				value={value}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'address') {
		return (
			<BlockAddressField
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
			<BlockAnchorField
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
			<BlockLinkField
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
				hint={field.hint}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={handleImageChange}
			/>
		);
	}

	if (field.kind === 'focus') {
		return (
			<BlockFocusField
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
				<BlockChoiceField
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
			<BlockIconField
				field={field}
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'colorset') {
		return (
			<BlockColorsetField
				value={getTextValue(value)}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}

	if (field.kind === 'lines') {
		return (
			<BlockLinesField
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
			<BlockListField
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

type BlockFieldSlotProps = {
	// The field's full path in the block's props, which names the slot.
	fullPath: string;
	// The field being asked for: when it is this one, the slot gets a ring. Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// The field itself.
	children: ReactNode;
};

// The place of one field in the panel, named by its full path, so BlockFields can find the field that is asked for;
// that field is marked with a ring for a moment.
export const BlockFieldSlot = ({
	fullPath,
	focusRequest,
	children,
}: BlockFieldSlotProps) => {
	return (
		<div
			data-field-path={fullPath}
			className={classNames('block-fields-field', focusRequest?.path === fullPath && 'is-flashed')}
		>
			{children}
		</div>
	);
};

export default BlockFieldInput;
