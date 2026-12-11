// BannerField is the banner of your team card on "Jij › Gegevens", for everyone in the team: the banner as it stands now
// with "Weghalen", the drop area for a new one, and the switch that shows it on Het team instead of the gold lines of
// your rank. The page saves the banner; this part only picks it.

import type { PickedImage } from '@/data/uploadImage';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import Switch from '@/materials/forms/Switch/Switch';

// The largest banner the bucket card-banners takes: 5 MB.
const MAX_BANNER_BYTES = 5 * 1024 * 1024;

// The width the preview takes at most, as wide as the form's column.
const PREVIEW_SIZE = 640;

export type BannerFieldProps = {
	// The banner in the form now. Defaults to none: then only the drop area shows.
	banner?: PickedImage;
	// Whether the banner shows on Het team; the switch is off without a banner.
	isShown: boolean;
	// Called with the banner just picked, or with undefined by "Weghalen".
	onBannerChange: (banner?: PickedImage) => void;
	// Called when the switch "Banner op je teamkaart" turns on or off.
	onShownChange: (isShown: boolean) => void;
};

const BannerField = ({
	banner,
	isShown,
	onBannerChange,
	onShownChange,
}: BannerFieldProps) => {
	const handleFiles = (files: File[]) => {
		const file = files[0];

		if (file) {
			onBannerChange({
				file,
				previewUrl: URL.createObjectURL(file),
			});
		}
	};

	const handleRemove = () => onBannerChange(undefined);

	return (
		<FieldSet
			legend="Je banner"
			className="banner-field"
		>
			{banner && (
				<div className="banner-field-preview">
					<Media
						src={banner.previewUrl}
						alt=""
						ratio="3by1"
						crop="50% 50%"
						size={PREVIEW_SIZE}
					/>
					<Button
						value="Weghalen"
						variant="outline"
						size="small"
						icon="trash"
						iconPosition="start"
						onClick={handleRemove}
					/>
				</div>
			)}
			<FileUpload
				label="Sleep je banner hierheen"
				description="Liggend, minstens 1200 × 400 pixels. Jpg, png of webp, tot 5 MB. Het midden blijft altijd te zien."
				buttonLabel="Kies een afbeelding"
				accept="image/jpeg,image/png,image/webp"
				maxSize={MAX_BANNER_BYTES}
				onFiles={handleFiles}
			/>
			<Switch
				label="Banner op je teamkaart"
				description="Uit: de gouden lijnen van je rang"
				checked={isShown}
				disabled={!banner}
				onCheckedChange={onShownChange}
			/>
		</FieldSet>
	);
};

export default BannerField;
