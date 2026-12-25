import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Link from '@/materials/basics/Link/Link';
import Menu from '@/materials/components/Menu/Menu';

/**
 * TimelineItem is one moment on a line through time: an icon in a circle, what happened, when or by whom, and what came
 * with it, such as a step of an expense claim, a warn in a member's history or a version of a page. It is an li, so an
 * ol holds it, and it draws the line to the moment under it.
 */
const TimelineItem = ({
	title,
	sub,
	link,
	text,
	quote,
	icon,
	tone = 'muted',
	isQuiet = false,
	actions,
	menuItems,
	children,
}) => (
	<li className={classNames('timeline-item', isQuiet && 'is-quiet')}>
		<IconMark
			icon={icon}
			size={32}
			tone={tone}
		/>
		<div className="timeline-item-body">
			<p className="body is-small timeline-item-title">{title}</p>
			{sub && (
				<p className="body is-small timeline-item-sub">
					{sub}
					{link && ' · '}
					{link && <Link {...link} />}
				</p>
			)}
			{text && <p className="body is-small timeline-item-sub">{text}</p>}
			{quote && <p className="body is-small timeline-item-quote">{quote}</p>}
			{actions && (
				<div className="timeline-item-actions">
					{actions.map((action) => (
						<Button
							key={action.value ?? action.ariaLabel}
							size="compact"
							{...action}
						/>
					))}
				</div>
			)}
			{children}
		</div>
		{menuItems && (
			<Menu
				triggerLabel={`Acties voor ${title}`}
				items={menuItems}
			/>
		)}
	</li>
);

export default TimelineItem;
