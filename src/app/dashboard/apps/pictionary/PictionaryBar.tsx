import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';

// The bar on top of Anime Pictionary: a back arrow to leave what is open, DAC's logo with the app's name, whether the
// publieksscherm is connected with a button to open it (when the player draws on this screen), the library (for whoever
// may change Apps) and the settings.

export type PictionaryBarProps = {
	// The back arrow at the start: a link back to "Apps" while choosing, a button that ends the round during one.
	action: ButtonProps;
	// Whether the publieksscherm answers.
	isScreenConnected: boolean;
	// Opens the publieksscherm; without it (drawing on paper) the bar shows nothing about it. Defaults to none.
	onScreenOpen?: () => void;
	// Opens the library of hints; without it the bar shows no button for it. Defaults to none.
	onLibraryOpen?: () => void;
	// Opens the settings.
	onSettingsOpen: () => void;
};

// The width of DAC's logo on a phone; an SVG, so the stylesheet sets its width from the tablet up.
const LOGO_SIZE = 26;

const PictionaryBar = ({
	action,
	isScreenConnected,
	onScreenOpen,
	onLibraryOpen,
	onSettingsOpen,
}: PictionaryBarProps) => (
	<header className="pictionary-bar">
		<Button
			{...action}
			variant="outline"
			size="small"
			icon="arrow-left"
		/>
		<span className="pictionary-bar-name">
			<Media
				variant="plain"
				src="/media/dac-logo-cutout.svg"
				alt=""
				size={LOGO_SIZE}
				ratio="1by1"
				mode="fit"
			/>
			<span className="pictionary-bar-title">Anime Pictionary</span>
		</span>
		{onScreenOpen && (
			<>
				<Tag
					value={isScreenConnected ? 'Publieksscherm verbonden' : 'Zonder publieksscherm'}
					tone={isScreenConnected ? 'good' : 'default'}
					isPill
				/>
				<Button
					variant="outline"
					size="small"
					value="Publieksscherm"
					icon="monitor"
					iconPosition="start"
					className="pictionary-bar-screen is-hidden"
					onClick={onScreenOpen}
				/>
				<span className="pictionary-bar-screen-round is-hidden">
					<Button
						variant="outline"
						size="small"
						icon="monitor"
						ariaLabel="Publieksscherm openen"
						onClick={onScreenOpen}
					/>
					<span className={classNames('pictionary-bar-dot', isScreenConnected && 'is-connected')} />
				</span>
			</>
		)}
		{onLibraryOpen && (
			<Button
				variant="outline"
				size="small"
				icon="book"
				ariaLabel="Bibliotheek"
				onClick={onLibraryOpen}
			/>
		)}
		<Button
			variant="outline"
			size="small"
			icon="sliders"
			ariaLabel="Instellingen"
			onClick={onSettingsOpen}
		/>
	</header>
);

export default PictionaryBar;
