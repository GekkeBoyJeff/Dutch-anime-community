// PreviewScreen is "Voorbeeld": a post as it will be on the site, over the whole screen, before anything is
// live, on a computer, a tablet and a phone side by side, so all three can be checked at once. A bar on top says so and
// leads back to the editor or on to the next step; a narrow window has no room for three, and shows the phone only.

import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { PreviewDevice } from '@/materials/dashboard/content/SitePreview/SitePreview';
import SitePreview, { DEVICE_SIZES } from '@/materials/dashboard/content/SitePreview/SitePreview';
import PreviewBar from '@/materials/dashboard/PreviewBar/PreviewBar';

export type PreviewScreenProps = {
	// The preview page of the site: /voorbeeld/?post=<id>.
	src: string;
	// The name of the post, for the frames' titles.
	title: string;
	// The next step beside "Terug naar bewerken" ("Ter goedkeuring", "Publiceren"). Defaults to none.
	action?: ButtonProps;
	// Called by "Terug naar bewerken" and by Escape.
	onClose: () => void;
};

// The three screens, left to right, with their names.
const SCREENS: { device: PreviewDevice; label: string }[] = [
	{
		device: 'computer',
		label: 'Computer',
	},
	{
		device: 'tablet',
		label: 'Tablet',
	},
	{
		device: 'phone',
		label: 'Telefoon',
	},
];

// It is only drawn while it is open, so it covers the page for as long as it is there: the page behind it stands still
// and Escape closes it (useOverlay).
const PreviewScreen = ({
	src,
	title,
	action,
	onClose,
}: PreviewScreenProps) => {
	useOverlay(true, onClose);

	return (
		<div
			className="preview-screen"
			role="dialog"
			aria-modal="true"
			aria-label={`Voorbeeld van ${title}`}
			data-colorset="secondary"
		>
			<PreviewBar
				text="Voorbeeld · nog niet live"
				actions={[
					{
						variant: 'outline',
						icon: 'arrow-left',
						value: 'Terug naar bewerken',
						onClick: onClose,
					},
					...(action ? [action] : []),
				]}
			/>
			<div className="preview-screen-screens">
				{SCREENS.map((screen) => (
					<div
						key={screen.device}
						className={classNames('preview-screen-screen', `is-${screen.device}`)}
						// Each screen takes a share of the width as large as its real width, so all three are shrunk alike and their
						// text is one size; the share follows the device, which no class can know.
						style={{ flexGrow: DEVICE_SIZES[screen.device].width }}
					>
						<p className="body is-small preview-screen-label">{screen.label}</p>
						<SitePreview
							src={src}
							device={screen.device}
							title={`Voorbeeld van ${title} op een ${screen.label.toLowerCase()}`}
						/>
					</div>
				))}
			</div>
		</div>
	);
};

export default PreviewScreen;
