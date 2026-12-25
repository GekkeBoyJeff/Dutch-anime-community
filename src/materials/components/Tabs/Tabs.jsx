import { centerInRow } from '@/lib/centerInRow';
import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';

/**
 * Tabs is a row of tabs under a page title, one link per part of one thing, such as an event's "Overzicht",
 * "Programma", "Rooster" and "Kosten", each a page of its own. A count beside a tab says how much waits there, and a
 * line marks the page you are on.
 *
 * On a phone and a tablet a row that does not fit scrolls sideways and fades out at the edge until you reach its end,
 * so you see there is more; a row that fits never fades. The browser works the fade out from how far the row is
 * scrolled (a scroll-driven animation); one that cannot shows no fade. When the page opens and when you go to another
 * tab, the row scrolls the tab you are on to its middle, so that tab is never hidden
 * past the edge; only the row scrolls, so nothing else on the page moves. A link that changes the address is not an
 * ARIA tab, so the row is a navigation of links that look like tabs. The line under the tab you are on is one marker
 * that slides to the next tab, so moving between the parts of a detail, which stay on one page, shows where you went;
 * in a browser that cannot place it on that tab (CSS anchor positioning), the tab draws its own line. The row is the
 * marker's containing block, so the marker finds the tab of its own row; it comes last, so it lies over the tab's own
 * hover line. A page transition can name the marker (--tabs-marker-name), so it slides from the old page's tab to the
 * new one's.
 */
const Tabs = ({
	items,
	value,
	ariaLabel,
	className,
}) => {
	return (
		<nav
			className={classNames('tabs', className)}
			aria-label={ariaLabel}
		>
			<div className="tabs-list">
				{items.map((item, index) => (
					<Interactive
						key={item.label}
						ref={index === value ? centerInRow : undefined}
						url={item.url}
						ariaCurrent={index === value ? 'page' : undefined}
					>
						{item.label}
						{typeof item.count === 'number' && (
							<Tag
								// A new count is a new element, so it enters with the tick in the stylesheet.
								key={item.count}
								value={String(item.count)}
								tone="count"
							/>
						)}
					</Interactive>
				))}
				<span className="tabs-marker" />
			</div>
		</nav>
	);
};

export default Tabs;
