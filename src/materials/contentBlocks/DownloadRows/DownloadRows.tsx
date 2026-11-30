// DownloadRows is the "Downloads" block: rows of a text with a download button beside a preview, such as the logo and
// the photos for the press on Contact. The files themselves are ZIPs in public/.

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ResponsiveSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// The download of one row: a ZIP file in public/.
export type DownloadRowsFile = {
	// The button text: 'Logo’s downloaden'.
	value: string;
	// The address of the file: '/downloads/dac-logo.zip'.
	url: string;
	// A short line under the button on what is in it: 'SVG en PNG, in een ZIP'.
	note?: string;
};

// The row with the logo, shown on a light, a dark and a warm background so you see it works on each.
export type DownloadRowsLogo = {
	// The title of the row: 'Het logo'.
	title: string;
	// One or two sentences on how to use it.
	text: string;
	// The file with every version of the logo.
	action: DownloadRowsFile;
	// The logo for a light background.
	src: string;
	// The logo for a dark background.
	srcOnDark: string;
	// What the logo shows, for screen readers: 'Het logo van Dutch Anime Community'.
	alt?: string;
};

// The row with photos for the press.
export type DownloadRowsPhotos = {
	// The title of the row: 'Foto’s'.
	title: string;
	// One or two sentences on what they show and how to credit them.
	text: string;
	// The file with all the photos.
	action: DownloadRowsFile;
	// A few of the photos as a preview: the first large, the next two beside it. Defaults to none.
	items?: MediaProps[];
};

export type DownloadRowsProps = {
	// The section's colour, one of the five colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// The head of the section (see SectionHeadProps): a word above the title, one sentence with a full stop ('Logo en
	// foto’s.') and an intro beside it, which may contain a link such as the e-mail address.
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The row with the logo. Leave it out for none.
	logo?: DownloadRowsLogo;
	// The row with the photos. Leave it out for none.
	photos?: DownloadRowsPhotos;
	// An id, so a link can jump to this section: 'logo-en-fotos' for 'Logo en foto’s' in the footer. Defaults to none.
	id?: string;
};

type DownloadRowsTextProps = {
	// The title of the row: 'Het logo'.
	title: string;
	// One or two sentences on what the row offers.
	text: string;
	// The download button, with its line under it.
	action: DownloadRowsFile;
};

// Where the preview of a row sits: beside the text on a desktop, under it on a tablet and a phone.
const PREVIEW_SPAN: ResponsiveSpan = {
	default: 12,
	desktop: 7,
};

const PREVIEW_OFFSET: ResponsiveSpan = {
	desktop: 5,
};

// The large first cell of a preview, full width on a phone and beside the other two from a tablet.
const MAIN_SPAN: ResponsiveSpan = {
	default: 12,
	tablet: 7,
};

// The two cells beside the large first one: next to each other under it on a phone, stacked beside it from a tablet.
const SIDE_SPAN: ResponsiveSpan = {
	default: 6,
	tablet: 5,
};

// The left part of a row: its title, what it is and the download button.
const DownloadRowsText = ({
	title,
	text,
	action,
}: DownloadRowsTextProps) => {
	return (
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="download-rows-text"
		>
			<Title
				value={title}
				size={3}
				element="h3"
			/>
			<Content
				value={text}
				size="standard"
				className="download-rows-description"
			/>
			<Button
				variant="outline"
				url={action.url}
				download
				value={action.value}
				className="download-rows-download"
			/>
			{action.note && (
				<p className="body is-small download-rows-note">{action.note}</p>
			)}
		</Column>
	);
};

// The largest a logo and a photo are drawn, measured on the site. A logo keeps its own shape inside a square of that
// size.
const LOGO_SIZE: MediaSize = {
	default: 296,
	tablet: 288,
	desktop: 168,
};
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 680,
	desktop: 416,
};

const DownloadRows = ({
	colorset = 'light',
	heading,
	level = 2,
	logo,
	photos,
	id,
}: DownloadRowsProps) => {
	return (
		<Section
			id={id}
			colorset={colorset}
			className="download-rows"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
					className="download-rows-head"
				/>

				{logo && (
					<Columns className="download-rows-row">
						<DownloadRowsText
							title={logo.title}
							text={logo.text}
							action={logo.action}
						/>
						<Column
							span={PREVIEW_SPAN}
							offset={PREVIEW_OFFSET}
						>
							<Columns>
								<Column
									span={MAIN_SPAN}
									className="download-rows-cell is-main"
								>
									<div
										className="download-rows-panel"
										data-colorset="white"
									>
										<Media
											variant="plain"
											src={logo.src}
											alt={logo.alt}
											size={LOGO_SIZE}
											ratio="1by1"
											className="download-rows-logo"
										/>
									</div>
								</Column>
								<Column
									span={SIDE_SPAN}
									className="download-rows-cell is-side"
								>
									<div
										className="download-rows-panel"
										data-colorset="dark"
									>
										<Media
											variant="plain"
											src={logo.srcOnDark}
											alt=""
											size={LOGO_SIZE}
											ratio="1by1"
											className="download-rows-logo"
										/>
									</div>
								</Column>
								<Column
									span={SIDE_SPAN}
									className="download-rows-cell is-side"
								>
									<div
										className="download-rows-panel"
										data-colorset="primary"
									>
										<Media
											variant="plain"
											src={logo.src}
											alt=""
											size={LOGO_SIZE}
											ratio="1by1"
											className="download-rows-logo"
										/>
									</div>
								</Column>
							</Columns>
						</Column>
					</Columns>
				)}

				{photos && (
					<Columns className="download-rows-row">
						<DownloadRowsText
							title={photos.title}
							text={photos.text}
							action={photos.action}
						/>
						<Column
							span={PREVIEW_SPAN}
							offset={PREVIEW_OFFSET}
						>
							<Columns>
								{(photos.items ?? []).map((photo, index) => (
									<Column
										key={photo.src}
										span={index === 0 ? MAIN_SPAN : SIDE_SPAN}
										className={index === 0 ? 'download-rows-cell is-main' : 'download-rows-cell is-side'}
									>
										<Media
											{...photo}
											size={IMAGE_SIZE}
											ratio={index === 0 ? '4by3' : '16by10'}
										/>
									</Column>
								))}
							</Columns>
						</Column>
					</Columns>
				)}
			</Container>
		</Section>
	);
};

export default DownloadRows;
