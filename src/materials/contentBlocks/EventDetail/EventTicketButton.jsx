import Button from '@/materials/basics/Button/Button';

// An address on another site, which opens in a new tab.
const isExternalUrl = (url) => /^https?:\/\//.test(url);

/**
 * EventTicketButton is the button of an event's sign-up, on the card and under the date on a phone: it goes to its url,
 * or does what the page says (onAction), or leads to signUpUrl.
 */
const EventTicketButton = ({
	// The button of the sign-up.
	action,
	// What the button does without a url.
	onAction,
	// Where it leads without a url and without onAction.
	signUpUrl,
	// Whether it takes the full width, as under the date on a phone. Defaults to false.
	isWide = false,
	// How tall it is, a size of Button: 'small' under the date on a phone. Defaults to the frame's size.
	size,
}) => (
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
