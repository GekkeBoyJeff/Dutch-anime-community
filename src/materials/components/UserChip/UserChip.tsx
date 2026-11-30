// UserChip is a member as a chip: their photo, their name with an optional line under it, and in the full layout a
// chevron to a menu. In the dashboard menu it is who is signed in and opens their own menu; under a news post it names
// the staff who helped.

import type { HTMLAttributes, Ref } from 'react';

import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses } from '@/lib/responsive';
import type { Responsive } from '@/lib/responsive';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

// What the chip shows: only the photo (face), the photo and the name (name), or the photo, the name and the chevron
// to the user menu (full).
export type UserChipLayout = 'face' | 'name' | 'full';

export type UserChipProps = {
	// The member's first name, beside the photo.
	name: string;
	// A second line under the name, any short text, such as a rank with its roles ("Yakuza · penningmeester"). Defaults
	// to none.
	detail?: string;
	// The member's Discord photo. Without it Amelia shows.
	avatarUrl?: string;
	// Where it goes, when it is a link (e.g. to "Mijn DAC").
	url?: string;
	// What happens on a press, when it opens the user menu instead.
	onClick?: () => void;
	// Whether the user menu it opens is open now.
	ariaExpanded?: boolean;
	// What it shows, for every width or per width (see UserChipLayout). Defaults to the photo on a phone and
	// everything from a tablet up, which keeps room in the bar for the menu button.
	layout?: Responsive<UserChipLayout>;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Base UI (the library behind Menu) can render the chip as the trigger of a menu through its `render` prop and
// passes its own attributes and ref along (id, role, keyboard handlers), so those are handed on to Interactive. Since
// React 19 a ref reaches a component as a plain prop, like any other.
type UserChipElementProps = UserChipProps & HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLButtonElement | HTMLAnchorElement> };

const UserChip = ({
	name,
	detail,
	avatarUrl,
	url,
	onClick,
	ariaExpanded,
	layout = {
		default: 'face',
		tablet: 'full',
	},
	className,
	ref,
	...rest
}: UserChipElementProps) => {
	return (
		<Interactive
			{...rest}
			ref={ref}
			url={url}
			onClick={onClick}
			ariaLabel={name}
			ariaExpanded={ariaExpanded}
			className={classNames('user-chip', buildResponsiveClasses('is', layout), className)}
		>
			<Avatar
				src={avatarUrl}
				size={40}
				className="user-chip-avatar"
			/>
			<span className="user-chip-text">
				<span className="user-chip-name">{name}</span>
				{detail && (
					<span className="user-chip-detail">{detail}</span>
				)}
			</span>
			<Icon
				name="chevron-down"
				className="user-chip-chevron"
			/>
		</Interactive>
	);
};

export default UserChip;
