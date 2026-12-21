// EventDetail is the "Evenement in detail" block: the page of one event, with everything you need to decide whether to
// go and one button to act: the photo, the date and the place, the sign-up with who else is going, what happens, who
// organises it, the programme and what is good to know. From the tablet up the sign-up is a card; on a phone it is the
// button over the full width with one line under it, right below the date and the place.

import { classNames } from '@/lib/classNames';
import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps, MediaRatio, MediaSize } from '@/materials/basics/Media/Media';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { AvatarStackProps } from '@/materials/components/AvatarStack/AvatarStack';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

import EventTicketCard from './EventTicketCard';
import EventTicketLine from './EventTicketLine';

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

// The link back above the event: '← Agenda'.
export type EventBackLink = {
	// The text: 'Agenda'.
	value: string;
	// Where it goes.
	url: string;
};

// The button of the sign-up. Without a url it does what the page says (onAction): signing up, or putting the event in
// your calendar. With a url it goes there instead: a place on another site, such as Discord, opens in a new tab; a page
// of this site, such as the thank-you post of an event that took place, opens in the same tab.
export type EventTicketAction = {
	// The text: 'Ik ga', 'Ik ben er ook', 'In je agenda', 'Op de wachtlijst', 'Lees de bedankpost'.
	value: string;
	// Where the button leads instead of doing what the page says. Defaults to none.
	url?: string;
	// The look: 'primary' (yellow) to go, 'outline' for what is left to do once you go, wait or went. Defaults to
	// 'primary'.
	variant?: 'primary' | 'outline';
	// The icon after the text: 'arrow-right', or 'calendar' for In je agenda. Defaults to none.
	icon?: IconName;
};

// A question with a link after it: under the note on the card, and at the end of the line on a phone.
export type EventTicketLink = {
	// The words before the link: 'Kan je toch niet?'.
	lead: string;
	// The link text: 'Afmelden'.
	value: string;
	// Where it goes: the event in the dashboard.
	url: string;
};

// What a phone shows under the wide button, after the faces: the places left in bold, then a short line.
export type EventTicketLine = {
	// The places left, in bold: 'Nog 8 plekken'. Defaults to none.
	places?: string;
	// The line: '16 gaan er al', 'Vol · 3 mensen op de wachtlijst', 'Je gaat'.
	value: string;
	// One sentence under the line: 'Je meldt je aan met je Discord-account.'. Defaults to none.
	note?: string;
};

// The sign-up as it stands: places left and "Ik ga", going, full, over, or your own con ticket and "Ik ben er ook".
export type EventTicket = {
	// The first line of the card: 'Gratis · nog 8 plekken', 'Je gaat', 'Vol · 3 op de wachtlijst'.
	title: string;
	// The colour of the title and of the places on a phone: 'gold' when few places are left. Defaults to the text's.
	tone?: 'gold';
	// A mark in a yellow circle before the title: 'check' when you go. On a phone it stands before the line in place of
	// the faces. Defaults to none.
	icon?: IconName;
	// One or two sentences under the title: 'Je meldt je aan met je Discord-account.'. Defaults to none.
	note?: string;
	// The button. Defaults to none, as for an event that took place and has no thank-you post yet.
	action?: EventTicketAction;
	// A question with a link under the note, such as cancelling. Defaults to none.
	link?: EventTicketLink;
	// What a phone shows under the button. Defaults to none: only the button.
	line?: EventTicketLine;
};

export type EventDetailProps = {
	// The event as a block on a page: its address (/events/<slug>). The page editor stores only this; the site fills
	// every other prop from that event in Evenementen when it is built.
	slug?: string;
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The link back above the event, on its own page: '← Agenda'. Defaults to none.
	back?: EventBackLink;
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
	// The date, written out: 'Zaterdag 17 januari'.
	dateLabel: string;
	// The time under the date: '13:00 tot 18:00'.
	timeLabel?: string;
	// Where, without the address: 'Spellenhuis, Den Haag'.
	placeLabel: string;
	// A line under the place: 'Het adres zie je als je je hebt aangemeld', or the address itself for who goes.
	placeNote?: string;
	// The sign-up as it stands.
	ticket: EventTicket;
	// Who is going: a few faces and a sentence that names the first ones and counts the rest, under the card. A phone
	// shows only the faces, before the ticket's line.
	going?: AvatarStackProps;
	// Who organises it.
	host?: EventHost;
	// What happens.
	about?: EventAbout;
	// The programme: a time and what happens.
	programme?: EventFacts;
	// What is good to know before you go.
	goodToKnow?: EventFacts;
	// What the button without a url does, such as signing in first when you are signed out, or downloading the
	// calendar file. The page decides.
	onAction?: () => void;
	// Where the button without a url leads when no onAction is given, as on a page that shows the event as a block:
	// signing in, and back to the event's own page.
	signUpUrl?: string;
};

// The photo beside the details: square on a computer, wide on a tablet, where it spans the page, and a low strip on a
// phone, so the title, the date and the button fit on the first screen.
const IMAGE_SIZE: MediaSize = {
	default: 704,
	tablet: 1168,
	desktop: 506,
};
const IMAGE_RATIO: Responsive<MediaRatio> = {
	default: '9by4',
	tablet: '16by10',
	desktop: '1by1',
};

const EventDetail = ({
	colorset = 'white',
	back,
	media,
	placeholder,
	kind,
	price,
	title,
	level = 1,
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
	onAction,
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
			className={classNames('event-detail', back && 'has-back')}
		>
			<Container>
				{back && (
					<Link
						value={back.value}
						url={back.url}
						icon="arrow-left"
						iconPosition="start"
					/>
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

							<ul className="event-detail-facts">
								<li className="event-detail-fact">
									<Icon name="calendar" />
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
								</li>
								<li className="event-detail-fact">
									<Icon name="map-pin" />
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
								</li>
							</ul>

							<EventTicketCard
								ticket={ticket}
								going={going}
								onAction={onAction}
								signUpUrl={signUpUrl}
							/>

							<EventTicketLine
								ticket={ticket}
								going={going}
								onAction={onAction}
								signUpUrl={signUpUrl}
							/>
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
			</Container>
		</Section>
	);
};

export default EventDetail;
