// EventTicketLine is an event's sign-up on a phone: the button over the full width right under the date and the place,
// with one line under it (the mark when you go, else the faces of who goes; the places left in bold; a short line; the
// link) and a note.

import { classNames } from '@/lib/classNames';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Link from '@/materials/basics/Link/Link';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import type { AvatarStackProps } from '@/materials/components/AvatarStack/AvatarStack';

import type { EventTicket } from './EventDetail';
import EventTicketButton from './EventTicketButton';

export type EventTicketLineProps = {
	// The sign-up.
	ticket: EventTicket;
	// Who goes: only their faces show, before the line. Defaults to none.
	going?: AvatarStackProps;
	// What the button without a url does.
	onAction?: () => void;
	// Where the button without a url leads without onAction.
	signUpUrl?: string;
};

const EventTicketLine = ({
	ticket,
	going,
	onAction,
	signUpUrl,
}: EventTicketLineProps) => {
	const { line, link } = ticket;

	return (
		<div className="event-detail-ticket-line">
			{ticket.action && (
				<EventTicketButton
					action={ticket.action}
					onAction={onAction}
					signUpUrl={signUpUrl}
					isWide
					size="small"
				/>
			)}
			{line && (
				<div className="body is-small event-detail-ticket-line-row">
					{ticket.icon && (
						<IconMark
							icon={ticket.icon}
							size="xs"
						/>
					)}
					{!ticket.icon && going && (
						<AvatarStack
							items={going.items}
							size={24}
						/>
					)}
					<p>
						{line.places && (
							<strong className={classNames('event-detail-ticket-line-places', ticket.tone && `is-${ticket.tone}`)}>
								{line.places}
							</strong>
						)}
						{line.places && ' · '}
						{line.value}
						{link && ' · '}
						{link?.lead && `${link.lead} `}
						{link && (
							<Link
								url={link.url}
								value={link.value}
							/>
						)}
					</p>
				</div>
			)}
			{line?.note && (
				<p className="body is-small event-detail-ticket-line-note">{line.note}</p>
			)}
		</div>
	);
};

export default EventTicketLine;
