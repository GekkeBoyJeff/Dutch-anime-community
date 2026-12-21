// EventTicketCard is an event's sign-up as a card, from the tablet up: the first line (with a mark when you go), a note,
// a link, the button on the right, and who goes under it.

import { classNames } from '@/lib/classNames';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import type { AvatarStackProps } from '@/materials/components/AvatarStack/AvatarStack';

import type { EventTicket } from './EventDetail';
import EventTicketButton from './EventTicketButton';

export type EventTicketCardProps = {
	// The sign-up.
	ticket: EventTicket;
	// Who goes, under the line. Defaults to none.
	going?: AvatarStackProps;
	// What the button without a url does.
	onAction?: () => void;
	// Where the button without a url leads without onAction.
	signUpUrl?: string;
};

const EventTicketCard = ({
	ticket,
	going,
	onAction,
	signUpUrl,
}: EventTicketCardProps) => (
	<div className="event-detail-ticket-card">
		<div className="event-detail-ticket-card-top">
			<div className="event-detail-ticket-card-words">
				<p className={classNames('event-detail-ticket-card-title', ticket.tone && `is-${ticket.tone}`)}>
					{ticket.icon && (
						<IconMark
							icon={ticket.icon}
							size="xs"
						/>
					)}
					<Title
						value={ticket.title}
						size={4}
						element="span"
					/>
				</p>
				{ticket.note && (
					<p className="body is-small event-detail-ticket-card-note">{ticket.note}</p>
				)}
				{ticket.link && (
					<p className="body is-small event-detail-ticket-card-link">
						{`${ticket.link.lead} `}
						<Interactive
							url={ticket.link.url}
							value={ticket.link.value}
						/>
					</p>
				)}
			</div>
			{ticket.action && (
				<EventTicketButton
					action={ticket.action}
					onAction={onAction}
					signUpUrl={signUpUrl}
				/>
			)}
		</div>

		{going && (
			<AvatarStack {...going} />
		)}
	</div>
);

export default EventTicketCard;
