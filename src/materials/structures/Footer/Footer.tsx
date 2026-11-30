// Footer is the footer under every public page: a white card below the page, as wide as the white panel that holds
// the page. At the top the logo and name with a button such as "Steun DAC", then one sentence about DAC with round
// buttons to the social networks beside four groups of links, and at the bottom the copyright with small links.

import { classNames } from '@/lib/classNames';
import type { Action } from '@/materials/basics/Actions/Actions';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';

// A text link in the footer.
export type FooterLink = {
	// The link text.
	value: string;
	// Where the link goes.
	url: string;
};

// One group of links under a small heading, e.g. "Meedoen".
export type FooterColumn = {
	// The heading above the links.
	title: string;
	// The links in the group, in order.
	links: FooterLink[];
};

// The logo and name at the top of the footer.
export type FooterBrand = {
	// The name beside the logo. It is also used in the copyright line.
	title: string;
	// The address of the logo image.
	src: string;
};

// A round icon button to a social network.
export type FooterSocial = {
	// The name of the network, e.g. "Instagram". A screen reader reads it out instead of the icon.
	value: string;
	// Where the button goes. It opens in a new tab.
	url: string;
	// The icon on the button.
	icon: IconName;
};

export type FooterProps = {
	// The logo and name at the top.
	brand: FooterBrand;
	// Buttons beside the name, e.g. "Steun DAC". Defaults to none.
	actions?: Action[];
	// One sentence about DAC above the social buttons. Defaults to none.
	about?: string;
	// Round buttons to social networks. Defaults to none.
	socials?: FooterSocial[];
	// Groups of links, e.g. "Meedoen" and "DAC": four in a row from the tablet width up, two by two on a phone.
	// Defaults to none.
	navColumns?: FooterColumn[];
	// Small links in the bottom line beside the copyright, e.g. "Cookies". Defaults to none.
	legalLinks?: FooterLink[];
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Footer = ({
	brand,
	actions = [],
	about,
	socials = [],
	navColumns = [],
	legalLinks = [],
	className,
}: FooterProps) => {
	// The site is a static export, so this is the year in which the page was built; a build in a new year updates it.
	const year = new Date().getFullYear();

	return (
		// data-colorset picks the colour theme for everything inside (theme.scss): the footer is always white.
		<footer
			className={classNames('footer', className)}
			data-colorset="white"
		>
			<div className="footer-top">
				<div className="footer-brand">
					<Media
						variant="plain"
						src={brand.src}
						alt=""
						size={48}
						ratio="1by1"
						className="footer-logo"
					/>
					{brand.title}
				</div>
				{actions.length > 0 && (
					<div className="footer-actions">
						{actions.map((action) => (
							// Each prop by name: the stored button comes from the page editor, and a spread would hand any key it
							// holds to the HTML element.
							<Button
								key={action.value}
								value={action.value}
								url={action.url}
								variant={action.variant}
								target={action.target}
								icon={action.icon}
							/>
						))}
					</div>
				)}
			</div>

			<Columns className="footer-middle">
				<Column
					span={{
						default: 12,
						desktop: 4,
					}}
				>
					{about && (
						<p className="body is-small footer-about">{about}</p>
					)}
					{socials.length > 0 && (
						<ul className="footer-socials">
							{socials.map((social) => (
								<li key={social.url}>
									<Button
										url={social.url}
										target="_blank"
										variant="outline"
										size="nav"
										icon={social.icon}
										ariaLabel={social.value}
									/>
								</li>
							))}
						</ul>
					)}
				</Column>

				{navColumns.length > 0 && (
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
						offset={{
							desktop: 5,
						}}
					>
						<nav aria-label="Footer">
							<Columns className="footer-columns">
								{navColumns.map((column) => (
									<Column
										key={column.title}
										span={{
											default: 6,
											tablet: 3,
										}}
									>
										<p className="body is-caption footer-heading">{column.title}</p>
										<ul className="footer-links">
											{column.links.map((link) => (
												<li key={link.url}>
													<Link
														url={link.url}
														value={link.value}
													/>
												</li>
											))}
										</ul>
									</Column>
								))}
							</Columns>
						</nav>
					</Column>
				)}
			</Columns>

			<div className="body is-caption footer-legal">
				<p>
					&copy; {year} {brand.title}
				</p>
				{legalLinks.length > 0 && (
					<ul className="footer-legal-links">
						{legalLinks.map((link) => (
							<li key={link.url}>
								<Interactive
									url={link.url}
									className="footer-legal-link"
								>
									{link.value}
								</Interactive>
							</li>
						))}
					</ul>
				)}
			</div>
		</footer>
	);
};

export default Footer;
