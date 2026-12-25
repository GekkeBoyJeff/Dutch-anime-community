import Button from '@/materials/basics/Button/Button';
import type { EventTicketAction } from '@/modules/events/data/siteEvents';
import type { ButtonSize } from '@/types/shapes';

export type EventTicketButtonProps = {
	// The button of the sign-up.
	action: EventTicketAction;
	// What the button does without a url.
	onAction?: () => void;
	// Where it leads without a url and without onAction.
	signUpUrl?: string;
	// Whether it takes the full width, as under the date on a phone. Defaults to false.
	isWide?: boolean;
	// How tall it is: 'small' under the date on a phone. Defaults to the frame's size.
	size?: ButtonSize;
};

// An address on another site, which opens in a new tab.
const isExternalUrl = (url: string): boolean => /^https?:\/\//.test(url);

/**
 * EventTicketButton is the button of an event's sign-up, on the card and under the date on a phone: it goes to its url,
 * or does what the page says (onAction), or leads to signUpUrl.
 */
const EventTicketButton = ({
	action,
	onAction,
	signUpUrl,
	isWide = false,
	size,
}: EventTicketButtonProps) => (
	<Button
		value={action.value}
		variant={action.variant}
		icon={action.icon}
		url={action.url ?? (onAction ? undefined : signUpUrl)}
		target={action.url && isExternalUrl(action.url) ? '_blank' : undefined}
		onClick={action.url ? undefined : onAction}
		isWide={isWide}
		size={size}
	/>
);

export default EventTicketButton;
