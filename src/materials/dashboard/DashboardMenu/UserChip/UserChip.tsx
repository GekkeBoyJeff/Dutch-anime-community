import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses } from '@/lib/responsive';
import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';

// What the chip shows: only the photo (face), or the photo and the name (name).
export type UserChipLayout = 'face' | 'name';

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
	// What it shows, for every width or per width (see UserChipLayout). Defaults to the photo on a phone and the photo
	// with the name from a tablet up.
	layout?: Responsive<UserChipLayout>;
};

/**
 * UserChip is a member as a chip: their photo, their name with an optional line under it. In the dashboard menu it is
 * who is signed in and leads to "Jij"; under a news post it names the staff who helped. Without a url it is no link,
 * only the chip.
 */
const UserChip = ({
	name,
	detail,
	avatarUrl,
	url,
	layout = {
		default: 'face',
		tablet: 'name',
	},
}: UserChipProps) => {
	if (!url) {
		return (
			<span className={classNames('user-chip', buildResponsiveClasses('is', layout))}>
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
			className={classNames('user-chip', buildResponsiveClasses('is', layout))}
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
