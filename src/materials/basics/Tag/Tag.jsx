import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { TagProps, TagTone } from '@/types/shapes';

// The tones that are a status, and so get a dot before the text when they have no icon.
const STATUS_TONES: TagTone[] = ['good', 'yellow', 'red', 'open', 'expired'];

/**
 * Tag is a small label for a fact, a kind or a status. Tags are labels, never buttons: they have no hover or focus. For
 * something you can click, use Pill or Button.
 */
const Tag = ({
	value,
	tone = 'default',
	icon,
	size = 'default',
	isPill = false,
	look = 'tinted',
}: TagProps) => {
	return (
		<span className={classNames('tag', `is-${tone}`, size !== 'default' && `is-${size}`, isPill && 'is-pill', look === 'control' && 'is-control')}>
			{STATUS_TONES.includes(tone) && !icon && (
				<span
					className="tag-dot"
					aria-hidden="true"
				/>
			)}
			{icon && <Icon name={icon} />}
			{value}
		</span>
	);
};

export default Tag;
