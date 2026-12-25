import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import FactList from '@/materials/components/FactList/FactList';
import IconFactList from '@/materials/components/IconFactList/IconFactList';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { EventDetailProps } from '@/modules/events/data/siteEvents';
import type { MediaRatio, MediaSize, Responsive } from '@/types/shapes';

import EventTicketCard from './EventTicketCard';
import EventTicketLine from './EventTicketLine';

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

/**
 * EventDetail is the "Evenement in detail" block: the page of one event, with everything you need to decide whether to
 * go and one button to act: the photo, the date and the place, the sign-up with who else is going, what happens, who
 * organises it, the programme and what is good to know. From the tablet up the sign-up is a card; on a phone it is the
 * button over the full width with one line under it, right below the date and the place.
 */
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
					<Column span={{ desktop: 5 }}>
						<PhotoPlaceholder
							media={media}
							name={placeholder}
							size={IMAGE_SIZE}
							ratio={IMAGE_RATIO}
						/>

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
						span={{ desktop: 6 }}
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

							<IconFactList
								items={[
									{
										icon: 'calendar',
										value: dateLabel,
										note: timeLabel,
									},
									{
										icon: 'map-pin',
										value: placeLabel,
										note: placeNote,
									},
								]}
							/>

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
