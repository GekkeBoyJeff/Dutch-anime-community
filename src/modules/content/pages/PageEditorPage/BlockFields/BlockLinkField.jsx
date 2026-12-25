import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { copyWithValueAt, getTextValue, getValueAt } from '@/modules/content/lib/blockValues';
import BlockTypedField from '@/modules/content/pages/PageEditorPage/BlockTypedField/BlockTypedField';

import BlockAddressField from './BlockAddressField';
import type { BlockFieldFocusRequest } from './BlockFields';

type BlockLinkFieldProps = {
	// The link field as the block's editor file describes it: its label, hint, most characters and words key.
	field: BlockField & { kind: 'link' };
	// The field's path in the block's props, so a click on its words in the page opens it ("action").
	fullPath: string;
	// The link as stored: { value, url }, maybe with its look and icon.
	value: unknown;
	// Whether the fields are locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for: when it is in this link, the link opens (see BlockFieldFocusRequest).
	focusRequest?: BlockFieldFocusRequest;
	// The head of the field's group already says its name ("Knop" under "Knop"), so it is only read out. Defaults to
	// false.
	isLabelHidden?: boolean;
	// Called with the new link, or undefined when both its words and its address are emptied.
	onValueChange: (value: unknown) => void;
};

/**
 * A button or a text link: its name, then one row with its words and where it leads ("Bekijk de agenda", "Naar
 * /agenda"). The row opens to its words and its address one under the other, and closes again with the same row or
 * "Inklappen", like an item of a list. Emptying both takes the link away; a look or an icon it has stays, and then both
 * are asked for. One without the other is asked for at once, as "Ter goedkeuring" does, so such a link opens by itself.
 */
const BlockLinkField = ({
	field,
	fullPath,
	value,
	disabled,
	focusRequest,
	isLabelHidden = false,
	onValueChange,
}: BlockLinkFieldProps) => {
	const words = getTextValue(getValueAt(value, 'value'));
	const address = getTextValue(getValueAt(value, 'url'));
	// The link is there (as an object), maybe without its words or its address.
	const hasLink = value !== undefined;
	const [isOpen, setIsOpen] = useState(hasLink && (!words || !address));
	// The request that last opened it, so each request opens it once and it can then be closed (see BlockListField).
	const [openedFor, setOpenedFor] = useState<number>();

	if (focusRequest && focusRequest.count !== openedFor && (focusRequest.path === fullPath || focusRequest.path.startsWith(`${fullPath}.`))) {
		setOpenedFor(focusRequest.count);
		setIsOpen(true);
	}

	const handleChange = (key: string, text: string) => {
		const link = copyWithValueAt(value ?? {}, key, text === '' ? undefined : text) as Record<string, unknown>;

		onValueChange(Object.keys(link).length === 0 ? undefined : link);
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
							onValueChange={(text) => handleChange('value', text)}
						/>
						<BlockAddressField
							label="Naar"
							isRequired={hasLink}
							requiredMessage={words ? 'Vul ook het adres in, of maak de tekst leeg.' : 'Vul het adres in.'}
							value={address}
							disabled={disabled}
							onValueChange={(text) => handleChange('url', text)}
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

export default BlockLinkField;
