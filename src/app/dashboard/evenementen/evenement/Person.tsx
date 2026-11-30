import Avatar from '@/materials/basics/Avatar/Avatar';

import './Person.scss';

// One person of the con's staff in a row on the con's "Overzicht": their photo (or Amelia), and their name over what
// they do there.

type PersonProps = {
	// The person's name, on the first line.
	name: string;
	// What they do, under the name, e.g. the days they stand at the con. Defaults to none.
	role?: string;
	// The address of their photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
};

const Person = ({
	name,
	role,
	avatarUrl,
}: PersonProps) => {
	return (
		<div className="person">
			<span className="person-avatar">
				<Avatar
					src={avatarUrl}
					size={48}
				/>
			</span>
			<span className="person-info">
				<span className="person-name">{name}</span>
				{role !== undefined && (
					<span className="person-role">{role}</span>
				)}
			</span>
		</div>
	);
};

export default Person;
