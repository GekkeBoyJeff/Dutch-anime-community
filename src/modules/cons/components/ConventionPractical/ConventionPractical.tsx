// ConventionPractical is a con's "Informatie" as it is read: a line on top that says who reads it and who changed it
// last, with its buttons at its end, then a row per part: "Waar" first, with the place in bold, its address and "Route",
// then each part with its icon, its name and its lines two by two, and for an edition its files and who to ask. On a
// phone the buttons stand under the line and each name over what it holds.

import type { Person } from '@/data/loadPeople';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import FileList from '@/materials/dashboard/FileList/FileList';
import type { FileListItem } from '@/materials/dashboard/FileList/FileList';

import ConventionPracticalRow from './ConventionPracticalRow';

// One part of Informatie as it is shown.
export type PracticalPart = {
	// What tells it apart in the list: "12", or "convention-12" and "edition-3" in an edition.
	key: string;
	// "Parkeren en ov".
	title: string;
	// The icon before the name: a car for "Parkeren en ov".
	icon: IconName;
	// Its lines: "Auto" with "P1 Jaarbeurs; parkeerkaart nodig"; a line without a label stands across both columns.
	facts: Fact[];
};

// Where the con is, for the row "Waar".
export type PracticalPlace = {
	// The place, in bold: "Jaarbeurs Utrecht".
	name: string;
	// The address under it, with "Route" to it: "Jaarbeursplein 6, Utrecht". Defaults to none, and no route.
	address?: string;
};

export type ConventionPracticalProps = {
	// The line on top: "De staff van elke editie leest dit · bijgewerkt door Fleur op 4 dec".
	text: string;
	// The buttons at the end of the line on top, such as "Informatie aanpassen", drawn outlined. Defaults to none.
	actions?: ButtonProps[];
	// Where the con is, the first row "Waar".
	place: PracticalPlace;
	// The parts, in their order, a row each.
	items: PracticalPart[];
	// The files of an edition for its staff, in the row "Bestanden". Defaults to none: no row.
	files?: FileListItem[];
	// Who at DAC keeps the contact with the con, in the row "Vragen over de con". Defaults to none: no row.
	contact?: Person;
};

// "Route" under where a con is: the way there in Google Maps, from wherever the reader is.
const buildRouteUrl = (address: string): string => (
	`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
);

const ConventionPractical = ({
	text,
	actions = [],
	place,
	items,
	files = [],
	contact,
}: ConventionPracticalProps) => (
	<div className="convention-practical">
		<div className="convention-practical-top">
			<p className="body is-small convention-practical-source">{text}</p>
			{actions.length > 0 && (
				<div className="convention-practical-actions">
					{actions.map((action) => (
						<Button
							key={action.value}
							{...action}
							variant="outline"
						/>
					))}
				</div>
			)}
		</div>
		<ConventionPracticalRow
			icon="map-pin"
			title="Waar"
		>
			<p className="body is-small convention-practical-place">
				<strong className="convention-practical-place-name">{place.name}</strong>
				{place.address && <span>{place.address}</span>}
			</p>
			{place.address && (
				<Link
					value="Route"
					url={buildRouteUrl(place.address)}
					target="_blank"
					icon="arrow-up-right"
				/>
			)}
		</ConventionPracticalRow>
		{items.map((part) => (
			<ConventionPracticalRow
				key={part.key}
				icon={part.icon}
				title={part.title}
			>
				<FactList
					variant="two-column"
					items={part.facts}
				/>
			</ConventionPracticalRow>
		))}
		{files.length > 0 && (
			<ConventionPracticalRow
				icon="file"
				title="Bestanden"
			>
				<FileList items={files} />
			</ConventionPracticalRow>
		)}
		{contact && (
			<ConventionPracticalRow
				icon="chat"
				title="Vragen over de con"
			>
				<ul>
					<ListItem
						avatar={{ src: contact.avatarUrl }}
						title={contact.name}
						sub="Regelt het contact met de con; vraag het in Discord"
					/>
				</ul>
			</ConventionPracticalRow>
		)}
	</div>
);

export default ConventionPractical;
