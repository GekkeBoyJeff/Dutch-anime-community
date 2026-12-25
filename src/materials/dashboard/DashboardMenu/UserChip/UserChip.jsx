import Avatar from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';

/**
 * UserChip is a member as a chip: their photo, their name with an optional line under it. In the dashboard menu it is
 * who is signed in and leads to "Jij". Without a url it is no link, only the chip.
 */
const UserChip = ({
	name,
	detail,
	avatarUrl,
	url,
}) => {
	if (!url) {
		return (
			<span className="user-chip">
				<Avatar
					src={avatarUrl}
					size={40}
				/>
				<span className="user-chip-text">
					<span className="user-chip-name">{name}</span>
					{detail && (
						<span className="user-chip-detail">{detail}</span>
					)}
				</span>
			</span>
		);
	}

	return (
		<Interactive
			url={url}
			ariaLabel={name}
			className="user-chip"
		>
			<Avatar
				src={avatarUrl}
				size={40}
			/>
			<span className="user-chip-text">
				<span className="user-chip-name">{name}</span>
				{detail && (
					<span className="user-chip-detail">{detail}</span>
				)}
			</span>
		</Interactive>
	);
};

export default UserChip;
