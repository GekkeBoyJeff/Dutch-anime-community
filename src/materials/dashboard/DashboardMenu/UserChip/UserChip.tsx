import Avatar from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type UserChipProps = {
	// The member's name, beside the photo.
	name: string;
	// A second line under the name, any short text, such as a rank with its roles ("Yakuza · penningmeester"). Defaults
	// to none.
	detail?: string;
	// The member's Discord photo. Without it Amelia shows.
	avatarUrl?: string;
	// Where it goes, when it is a link (e.g. to "Jij"). Defaults to none: then it is not a link.
	url?: string;
};

/**
 * UserChip is a member as a chip: their photo, their name with an optional line under it. In the dashboard menu it is
 * who is signed in and leads to "Jij". Without a url it is no link, only the chip.
 */
const UserChip = ({
	name,
	detail,
	avatarUrl,
	url,
}: UserChipProps) => {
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
