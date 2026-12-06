// PersonChip is a person in a row of people, such as who stands on a block of the roster or who is staff at a con: a
// small round photo (Amelia without one) and a first name. A row of them wraps; a dashed Button at its end adds
// someone.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Interactive from '@/materials/basics/Interactive/Interactive';

// How a chip looks:
// default: someone with an account, with their photo or Amelia.
// me: you, in gold, so you find yourself in a roster at a glance.
// name: someone without an account, only a name (allowed in the staff of a con).
// new: just added, in green.
// past: someone whose block is over, faded into the background.
// off: switched off (crossed out), such as a staff member who cannot come after all.
export type PersonChipVariant = 'default' | 'me' | 'name' | 'new' | 'past' | 'off';

export type PersonChipProps = {
	// The first name, or "Jij" for you.
	name: string;
	// How the chip looks (see PersonChipVariant). Defaults to 'default'.
	variant?: PersonChipVariant;
	// Their Discord photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
	// Called by the × at the end, to take them out. Defaults to none: no ×.
	onRemove?: () => void;
	// Extra classes on the root element.
	className?: string;
};

const PersonChip = ({
	name,
	variant = 'default',
	avatarUrl,
	onRemove,
	className,
}: PersonChipProps) => {
	return (
		<span className={classNames('person-chip', `is-${variant}`, className)}>
			<Avatar
				src={avatarUrl}
				size={24}
			/>
			<span className="person-chip-name">{name}</span>
			{onRemove && (
				<Interactive
					icon="close"
					value={`${name} weghalen`}
					onClick={onRemove}
				/>
			)}
		</span>
	);
};

export default PersonChip;
