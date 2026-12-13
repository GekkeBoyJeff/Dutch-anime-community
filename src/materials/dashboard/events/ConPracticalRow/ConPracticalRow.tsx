// ConPracticalRow is "Goed om te weten" at the foot of a shift card: the row, across the card's whole width under a
// line, that opens "Praktisch" of the con (the way in, the wristbands, parking and the con's rules). "Je volgende
// shift" and "Jouw shift" on Start show it for a con that is an edition of a convention.

import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import ListItem from '@/materials/basics/ListItem/ListItem';

export type ConPracticalRowProps = {
	// The con whose "Praktisch" the row opens.
	eventId: number;
};

const ConPracticalRow = ({ eventId }: ConPracticalRowProps) => (
	<ListItem
		variant="quiet"
		icon="info"
		title="Goed om te weten"
		sub="Ingang, bandjes, parkeren, regels"
		trailingIcon="chevron-right"
		url={buildEventPageUrl(eventId, 'praktisch')}
		className="con-practical-row"
	/>
);

export default ConPracticalRow;
