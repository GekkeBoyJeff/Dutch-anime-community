// SummaryRow is the row on a card's surface that sums up one subject and leads to its page: an icon in a square or a
// few small stamps at the start, a title with one line under it, and an arrow. The title is the link, stretched over
// the surface the row stands on (an inset Card's), so the whole surface leads there.

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Stamp from '@/materials/components/Stamp/Stamp';
import type { StampProps } from '@/materials/components/Stamp/Stamp';

export type SummaryRowProps = {
	// The first line, in medium weight: 'Kaikei-supporter', '3 badges'.
	title: string;
	// One line under it: 'Sinds maart 2025'. Defaults to none.
	sub?: string;
	// Where the row leads.
	url: string;
	// The icon in a square at the start: 'heart'. Defaults to none: the row starts with its stamps.
	icon?: IconName;
	// How the square around the icon looks (see ICON_MARK_TONES). Defaults to 'default'.
	tone?: IconMarkTone;
	// Small stamps at the start, each a little over the one before: one per badge, or empty ones where badges can come.
	// Defaults to none.
	stamps?: StampProps[];
};

const SummaryRow = ({
	title,
	sub,
	url,
	icon,
	tone = 'default',
	stamps,
}: SummaryRowProps) => (
	<div className="summary-row">
		{icon && (
			<IconMark
				icon={icon}
				size="l"
				tone={tone}
				shape="square"
			/>
		)}
		{stamps && (
			<ul
				className="summary-row-stamps"
				// The stamps only repeat what the title says ("3 badges"), so a screen reader skips them.
				aria-hidden="true"
			>
				{stamps.map((stamp, index) => (
					<li
						// The stamps have no id of their own and keep their order.
						key={index}
						className="summary-row-stamp"
					>
						<Stamp
							value={stamp.value}
							text={stamp.text}
							tone={stamp.tone}
							size="s"
						/>
					</li>
				))}
			</ul>
		)}
		<div className="summary-row-text">
			<p className="body summary-row-title">
				<Interactive
					url={url}
					value={title}
				/>
			</p>
			{sub && <p className="body is-small summary-row-sub">{sub}</p>}
		</div>
		<Icon name="chevron-right" />
	</div>
);

export default SummaryRow;
