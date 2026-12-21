// EventDetail is the "Evenement in detail" block: the page of one event, with everything you need to decide whether to
// go and one button to sign up: the photo, the date and the place, the ticket with who else is going, what happens, who
// organises it, the programme and what is good to know.

import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Breadcrumb from '@/materials/basics/Breadcrumb/Breadcrumb';
import type { Crumb } from '@/materials/basics/Breadcrumb/Breadcrumb';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import type { AvatarStackProps } from '@/materials/components/AvatarStack/AvatarStack';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// Who organises the event.
export type EventHost = {
	// The words above the name: 'Georganiseerd door'.
	label: string;
	// The name, with the role when it matters: 'Name Surname · eventmanager'.
	name: string;
	// The photo on the organiser's card. Without it Amelia shows.
	avatarUrl?: string;
};

// What happens at the event, in a few sentences under a title.
export type EventAbout = {
	// The title: 'Wat we doen'.
	title: string;
	// The sentences.
	text: string;
};

// A title over a list of short facts: the programme, or what is good to know.
export type EventFacts = {
	// The title: 'Programma' or 'Goed om te weten'.
	title: string;
	// The rows: a time and what happens, or a label and what it says.
	items: Fact[];
};

// The button on the ticket. Without a url it signs you up. With a url it goes there instead: a place on another site,
// such as Discord for an event you do not sign up for, opens in a new tab; a page of this site, such as the report of
// an event that took place, opens in the same tab.
export type EventTicketAction = {
	// The text: 'Ik ga' at a meetup, 'Ik ga ook' at a con, 'Naar #cinema' for an online evening.
	value: string;
	// Where the button leads instead of signing up. Leave it out for a sign-up button.
	url?: string;
};

// A link under the ticket. It opens in a new tab.
export type EventTicketLink = {
	// The link text: 'Kaartverkoop bij Heroes Made in Asia'.
	value: string;
	// Where it goes.
	url: string;
};

// What the event says about getting in, as the event form sets it per kind: a meetup has places and "Ik ga"; at a con
// you need your own con ticket, bought from the con, and "Ik ga ook" lets the crew know you come; an online evening is
// free and needs no signing up.
export type EventTicket = {
	// The first line: 'Nog 8 plekken', 'Eigen conticket nodig' or 'Gratis, zonder aanmelden'.
	title: string;
	// One or two sentences under it: 'Je meldt je aan met je Discord-account'.
	note?: string;
	// The button beside the words. Defaults to none, as for an event that took place and has no report yet.
	action?: EventTicketAction;
	// A link under the ticket, e.g. to the con's own ticket sale.
	link?: EventTicketLink;
};

// The bar at the bottom of a phone's screen, so the sign-up button stays in reach while you read.
export type EventPhoneBar = {
	// The short name of the event: 'Spelletjesmiddag'.
	title: string;
	// The date and the places in one line: 'Za 17 jan · nog 8 plekken'.
	line: string;
};

export type EventDetailProps = {
	// The event as a block on a page: its address (/events/<slug>). The page editor stores only this; the site fills
	// every other prop from that event in Evenementen when it is built.
	slug?: string;
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The way back up, above the event: Agenda › the event. Defaults to none.
	breadcrumb?: Crumb[];
	// The photo of the event. Defaults to none.
	media?: MediaProps;
	// What shows when there is no photo (see PhotoPlaceholder): Amelia on a soft colour. Defaults to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// What kind of event it is, as a tag above the title: 'Meetup', 'Online', 'Con'.
	kind?: string;
	// What it costs, as a tag beside the kind: 'Gratis'.
	price?: string;
	// The name of the event, the title of the page.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// The day of the month, in the DateTile: '17'.
	day: string;
	// The month, short, in the DateTile: 'jan'.
	month: string;
	// The date, written out: 'Zaterdag 17 januari'.
	dateLabel: string;
	// The time under the date: '13:00 tot 18:00'.
	timeLabel?: string;
	// Where, without the address: 'Den Haag, Centrum'.
	placeLabel: string;
	// A line under the place: 'Het adres zie je als je je hebt aangemeld'. The address is only shown to who signed up.
	placeNote?: string;
	// What it takes to go, with the button: places and "Ik ga", your own con ticket and "Ik ga ook", or free online.
	ticket: EventTicket;
	// Who is going: a few faces and a sentence that names the first ones and counts the rest, under the ticket.
	going?: AvatarStackProps;
	// Who organises it.
	host?: EventHost;
	// What happens.
	about?: EventAbout;
	// The programme: a time and what happens.
	programme?: EventFacts;
	// What is good to know before you go.
	goodToKnow?: EventFacts;
	// The bar at the bottom of a phone's screen with the ticket's button. Leave it out to show none; without a button
	// on the ticket there is none either.
	phoneBar?: EventPhoneBar;
	// What happens when the sign-up button is pressed. The page decides, for example to sign in first when you are
	// signed out.
	onSignUp?: () => void;
	// Where the sign-up button leads when no onSignUp is given, as on a page that shows the event as a block: signing
	// in, and back to the event's own page.
	signUpUrl?: string;
};

type TicketButtonProps = {
	// The button of the ticket.
	action: EventTicketAction;
	// What signing up does.
	onSignUp?: () => void;
	// Where signing up leads without onSignUp.
	signUpUrl?: string;
};

// The ticket's button, on the ticket and in the phone's bar: it signs you up, or, with a url, opens the place itself.
const TicketButton = ({
	action,
	onSignUp,
	signUpUrl,
}: TicketButtonProps) => {
	if (action.url) {
		const isExternal = /^https?:\/\//.test(action.url);

		return (
			<Button
				value={action.value}
				url={action.url}
				target={isExternal ? '_blank' : undefined}
				icon={isExternal ? 'arrow-up-right' : 'arrow-right'}
			/>
		);
	}

	return (
		<Button
			value={action.value}
			icon="arrow-right"
			url={onSignUp ? undefined : signUpUrl}
			onClick={onSignUp}
		/>
	);
};

// The photo beside the details: square on a phone and a computer, wide on a tablet, where it spans the page.
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 506,
};
const IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '1by1',
	tablet: '16by10',
	desktop: '1by1',
};

const EventDetail = ({
	colorset = 'white',
	breadcrumb = [],
	media,
	placeholder,
	kind,
	price,
	title,
	level = 1,
	day,
	month,
	dateLabel,
	timeLabel,
	placeLabel,
	placeNote,
	ticket,
	going,
	host,
	about,
	programme,
	goodToKnow,
	phoneBar,
	onSignUp,
	signUpUrl,
}: EventDetailProps) => {
	// A block on a page whose event was not filled in: no event chosen, or one that is not published. The site leaves
	// such a block out, so only the page editor's preview shows this line.
	if (!title) {
		return (
			<Section
				colorset={colorset}
				size="s"
				className="event-detail"
			>
				<Container>
					<p className="body event-detail-missing">Kies een evenement</p>
				</Container>
			</Section>
		);
	}

	return (
		<Section
			colorset={colorset}
			size="s"
			className="event-detail"
		>
			<Container>
				{breadcrumb.length > 0 && (
					<Breadcrumb items={breadcrumb} />
				)}

				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 5,
						}}
					>
						{media?.src ? (
							<Media
								{...media}
								size={IMAGE_SIZE}
								ratio={IMAGE_RATIO}
							/>
						) : (
							<PhotoPlaceholder
								name={placeholder}
								size={IMAGE_SIZE}
								ratio={IMAGE_RATIO}
							/>
						)}

						{host && (
							<div className="event-detail-host">
								<Avatar
									src={host.avatarUrl}
									size={48}
								/>
								<div>
									<p className="body is-small event-detail-host-label">{host.label}</p>
									<Title
										text={host.name}
										size={4}
										element="p"
									/>
								</div>
							</div>
						)}

						{programme && (
							<div className="event-detail-part event-detail-programme">
								<Title
									value={programme.title}
									size={3}
									element="h2"
								/>
								<FactList items={programme.items} />
							</div>
						)}
					</Column>

					<Column
						span={{
							default: 12,
							desktop: 6,
						}}
						offset={{
							desktop: 6,
						}}
					>
						<div className="event-detail-head">
							{(kind || price) && (
								<div className="event-detail-tags">
									{kind && <Tag value={kind} />}
									{price && <Tag value={price} />}
								</div>
							)}

							<Title
								value={title}
								size={1}
								element={`h${level}`}
							/>

							<div className="event-detail-fact">
								<DateTile
									day={day}
									month={month}
									isMonthFirst
								/>
								<div>
									<Title
										value={dateLabel}
										size={4}
										element="p"
									/>
									{timeLabel && (
										<p className="body is-small event-detail-fact-note">{timeLabel}</p>
									)}
								</div>
							</div>

							<div className="event-detail-fact">
								<span className="event-detail-fact-icon">
									<Icon name="map-pin" />
								</span>
								<div>
									<Title
										value={placeLabel}
										size={4}
										element="p"
									/>
									{placeNote && (
										<p className="body is-small event-detail-fact-note">{placeNote}</p>
									)}
								</div>
							</div>

							<div className="event-detail-ticket">
								<div className="event-detail-ticket-top">
									<div className="event-detail-ticket-words">
										<Title
											value={ticket.title}
											size={4}
											element="p"
										/>
										{ticket.note && (
											<p className="body is-small event-detail-fact-note">{ticket.note}</p>
										)}
									</div>
									{ticket.action && (
										<TicketButton
											action={ticket.action}
											onSignUp={onSignUp}
											signUpUrl={signUpUrl}
										/>
									)}
								</div>

								{going && (
									<AvatarStack {...going} />
								)}

								{ticket.link && (
									<div className="event-detail-ticket-row">
										<Link
											value={ticket.link.value}
											url={ticket.link.url}
											target="_blank"
											icon="arrow-up-right"
										/>
									</div>
								)}
							</div>
						</div>

						{about && (
							<div className="event-detail-part event-detail-about">
								<Title
									value={about.title}
									size={3}
									element="h2"
								/>
								<p className="body event-detail-about-text">{about.text}</p>
							</div>
						)}

						{goodToKnow && (
							<div className="event-detail-part event-detail-good-to-know">
								<Title
									value={goodToKnow.title}
									size={3}
									element="h2"
								/>
								<FactList items={goodToKnow.items} />
							</div>
						)}
					</Column>
				</Columns>

				{phoneBar && ticket.action && (
					// Plum, so the bar stands apart from the white page it floats over and the button keeps its yellow.
					<div
						className="event-detail-phone-bar"
						data-colorset="dark"
					>
						<div>
							<Title
								value={phoneBar.title}
								size={4}
								element="p"
							/>
							<p className="body is-small event-detail-phone-bar-line">{phoneBar.line}</p>
						</div>
						<TicketButton
							action={ticket.action}
							onSignUp={onSignUp}
							signUpUrl={signUpUrl}
						/>
					</div>
				)}
			</Container>
		</Section>
	);
};

export default EventDetail;
