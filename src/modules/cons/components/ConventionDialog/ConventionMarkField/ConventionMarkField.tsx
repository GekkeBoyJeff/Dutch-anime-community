import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import type { PickedImage } from '@/data/uploadImage';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Divider from '@/materials/basics/Divider/Divider';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import type { LetterMarkTone } from '@/materials/basics/LetterMark/LetterMark';
import Popover from '@/materials/components/Popover/Popover';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { Constants } from '@/types/database.types';

// The pictures to pick from, and the largest the bucket convention-logos accepts: 5 MB. A PNG, a JPG or a WebP goes up
// as the WebP the browser makes of it, which the bucket accepts too.
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

// The name a screen reader reads for each colour.
const COLOUR_NAMES: Record<LetterMarkTone, string> = {
	plum: 'Plum',
	purple: 'Paars',
	blue: 'Blauw',
	teal: 'Petrol',
	green: 'Groen',
	yellow: 'Oker',
	orange: 'Oranje',
	red: 'Rood',
};

export type ConventionMarkFieldProps = {
	// The letters as they were typed; empty while nobody typed any.
	shortName: string;
	// The letters a convention gets when nobody types any, from its name: "DCC" for "Dutch Comic Con".
	suggestedShortName: string;
	// The colour behind the letters.
	colour: LetterMarkTone;
	// The logo, stored or just picked. Defaults to none: the square shows the letters.
	logo?: PickedImage;
	// Called with the letters as they are typed.
	onShortNameChange: (shortName: string) => void;
	// Called with the colour chosen.
	onColourChange: (colour: LetterMarkTone) => void;
	// Called with the logo just picked, or with undefined by "Logo weghalen".
	onLogoChange: (logo?: PickedImage) => void;
};

/**
 * ConventionMarkField is the square beside a convention's name in its dialog: its logo, or its letters on its colour,
 * with a small pencil. Pressing it opens a panel (a sheet on a phone) to upload a logo, change it or take it away, and
 * to choose the letters and the colour a convention without a logo shows, which its members' badges keep. The dialog
 * saves; this part only picks.
 */
const ConventionMarkField = ({
	shortName,
	suggestedShortName,
	colour,
	logo,
	onShortNameChange,
	onColourChange,
	onLogoChange,
}: ConventionMarkFieldProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const [isOpen, setIsOpen] = useState(false);
	const letters = shortName.trim() || suggestedShortName;

	// The input is emptied after each pick, so the same file can be picked again after "Logo weghalen".
	const handlePick = (change: ChangeEvent<HTMLInputElement>) => {
		const input = change.currentTarget;
		const file = input.files?.[0];

		input.value = '';

		if (!file) {
			return;
		}

		if (!LOGO_TYPES.includes(file.type) || file.size > MAX_LOGO_BYTES) {
			notify({
				type: 'error',
				title: `${file.name} kan geen logo zijn. Kies een PNG, JPG, WebP of SVG van hooguit 5 MB.`,
			});
			return;
		}

		onLogoChange({
			file,
			previewUrl: URL.createObjectURL(file),
		});
	};

	return (
		<>
			<Popover
				open={isOpen}
				onOpenChange={setIsOpen}
				title="Logo of kleur"
				className="convention-mark-panel"
				trigger={(
					<Interactive
						className="convention-mark-field"
						ariaLabel={logo ? 'Logo veranderen' : 'Logo of kleur kiezen'}
					>
						<LetterMark
							value={letters}
							tone={colour}
							src={logo?.previewUrl}
							size={52}
						/>
						<span className="convention-mark-field-pencil">
							<Icon name="edit" />
						</span>
					</Interactive>
				)}
			>
				<div className="convention-mark-panel-logo">
					<Button
						variant="outline"
						icon="upload"
						value={logo ? 'Ander logo uploaden' : 'Logo uploaden'}
						isWide
						onClick={() => inputRef.current?.click()}
					/>
					<p className="body is-caption convention-mark-panel-hint">PNG, JPG, WebP of SVG. Vierkant past het best.</p>
					{logo && (
						<Button
							variant="text-danger"
							icon="trash"
							value="Logo weghalen"
							onClick={() => onLogoChange(undefined)}
						/>
					)}
				</div>
				<Divider />
				<Field
					label="Beginletters"
					description="Ook op de badges van leden, in de kleur hieronder."
				>
					<TextInput
						size="small"
						value={shortName}
						placeholder={suggestedShortName || 'Bijv. DCC'}
						maxLength={12}
						onChange={(change) => onShortNameChange(change.target.value)}
					/>
				</Field>
				<div
					className="convention-mark-panel-colours"
					role="group"
					aria-label="Kleur achter de beginletters"
				>
					{Constants.public.Enums.convention_colour.map((choice) => (
						<Interactive
							key={choice}
							className={`convention-mark-panel-colour is-${choice}`}
							ariaLabel={COLOUR_NAMES[choice]}
							ariaPressed={choice === colour}
							onClick={() => onColourChange(choice)}
						/>
					))}
				</div>
			</Popover>
			<input
				ref={inputRef}
				type="file"
				accept={LOGO_TYPES.join(',')}
				hidden
				onChange={handlePick}
			/>
		</>
	);
};

export default ConventionMarkField;
