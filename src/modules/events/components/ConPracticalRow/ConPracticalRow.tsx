import { buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import ListItem from '@/materials/components/ListItem/ListItem';

export type ConPracticalRowProps = {
	// The con whose "Informatie" the row opens.
	eventId: number;
};

/**
 * ConPracticalRow is "Goed om te weten" at the foot of a shift card: the row, under a line, that opens "Informatie" of
 * the con (the way in, the wristbands, parking and the con's rules). "Je volgende shift" and "Jouw shift" on Start show
 * it for a con that is an edition of a convention.
 */
const ConPracticalRow = ({ eventId }: ConPracticalRowProps) => (
	<ul className="con-practical-row">
		<ListItem
			icon="info"
			title="Goed om te weten"
			sub="Ingang, bandjes, parkeren, regels"
			trailingIcon="chevron-right"
			url={buildEventPageUrl(eventId, 'informatie')}
		/>
	</ul>
);

export default ConPracticalRow;
