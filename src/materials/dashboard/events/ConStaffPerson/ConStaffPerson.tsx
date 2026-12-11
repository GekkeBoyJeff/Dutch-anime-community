// ConStaffPerson is one person of the con's staff in a row on the con's "Overzicht": their photo (or Amelia), and their
// name over what they do there.

import Avatar from '@/materials/basics/Avatar/Avatar';

export type ConStaffPersonProps = {
	// The person's name, on the first line.
	name: string;
	// What they do, under the name, e.g. the days they stand at the con. Defaults to none.
	role?: string;
	// The address of their photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
};

const ConStaffPerson = ({
	name,
	role,
	avatarUrl,
}: ConStaffPersonProps) => {
	return (
		<div className="con-staff-person">
			<span className="con-staff-person-avatar">
				<Avatar
					src={avatarUrl}
					size={48}
				/>
			</span>
			<span className="con-staff-person-info">
				<span className="con-staff-person-name">{name}</span>
				{role !== undefined && (
					<span className="con-staff-person-role">{role}</span>
				)}
			</span>
		</div>
	);
};

export default ConStaffPerson;
