import { classNames } from '@/lib/classNames';
import { formatCount } from '@/lib/formatCount';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Pill from '@/materials/basics/Pill/Pill';

/**
 * SegmentedControl is a few choices of which one is chosen ("Alles 15 · Staff 10 · Met warn 3"): one track with the
 * chosen one white on it, a row of Pills with the chosen one in ink, or a row of tabs with a line under the chosen one,
 * which looks like Tabs but switches a view on the page instead of opening another. It is the one control for filtering
 * a list, for switching between days and for one choice out of a few, so such a choice always looks the same.
 *
 * Each choice is a toggle button (ariaPressed), so a screen reader hears which one is on. On a phone that has no room
 * for all choices the track scrolls sideways.
 */
const SegmentedControl = ({
	items,
	value,
	ariaLabel,
	onValueChange,
	size = 'default',
	variant = 'track',
	disabled = false,
}) => {
	// The fill of the chosen choice is one marker that slides to the choice that is pressed, in a browser that can place
	// it on that choice (CSS anchor positioning); elsewhere the chosen choice paints its own fill. The compact size keeps
	// its own fill, because its choices wrap onto a second line, and so does a locked control, whose choice cannot
	// change: there the fill fades with its choice, as every choice does. The track is the marker's containing block, so
	// the marker finds the chosen choice of its own control, also with several controls on one page; it comes first, so
	// the choices are drawn over it. Each pill paints its own fill, so a row of pills has no marker.
	const hasMarker = variant === 'track' && size !== 'compact' && !disabled;

	return (
		<div
			className={classNames(
				'segmented-control',
				size !== 'default' && `is-${size}`,
				variant !== 'track' && `is-${variant}`,
				hasMarker && 'has-marker',
			)}
			role="group"
			aria-label={ariaLabel}
		>
			{hasMarker && <span className="segmented-control-marker" />}
			{items.map((item) => {
				const isChosen = item.value === value;

				if (variant === 'pills') {
					return (
						<Pill
							key={item.value}
							value={item.label}
							icon={item.icon}
							count={item.count}
							isCountApart
							isActive={isChosen}
							disabled={disabled}
							onClick={() => onValueChange(item.value)}
						/>
					);
				}

				return (
					<Interactive
						key={item.value}
						ariaPressed={isChosen}
						disabled={disabled}
						onClick={() => onValueChange(item.value)}
					>
						{item.icon && <Icon name={item.icon} />}
						{item.label}
						{typeof item.count === 'number' && (
							<span
								// A new count is a new element, so it enters with the tick in the stylesheet.
								key={item.count}
								className="segmented-control-count"
							>
								{formatCount(item.count)}
							</span>
						)}
						{item.sub && <span className="segmented-control-sub">{item.sub}</span>}
					</Interactive>
				);
			})}
		</div>
	);
};

export default SegmentedControl;
