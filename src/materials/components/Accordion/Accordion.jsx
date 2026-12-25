'use client';

// 'use client' makes this component also run in the browser: Base UI opens and closes the rows with React hooks.
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';

/**
 * Accordion is a list of questions between thin lines, where each question opens to show its answer: the "Vragen" at
 * the bottom of most pages. A plus shows a row can open, a minus that it is open. Base UI handles the keyboard, the
 * screen reader attributes and the open and close animation.
 */
const Accordion = ({
	items,
	open,
	onOpenChange,
	className,
}) => {
	return (
		<BaseAccordion.Root
			className={classNames('accordion', className)}
			value={open}
			onValueChange={onOpenChange}
		>
			{items.map((item) => (
				<BaseAccordion.Item
					key={item.id}
					value={item.id}
					className="accordion-item"
				>
					<BaseAccordion.Header
						className="accordion-header"
						render={<h3 />}
					>
						<BaseAccordion.Trigger className="accordion-trigger">
							<Content
								element="span"
								value={item.title}
							/>
							<Icon
								name="plus"
								className="accordion-open-icon"
							/>
							<Icon
								name="minus"
								className="accordion-close-icon"
							/>
						</BaseAccordion.Trigger>
					</BaseAccordion.Header>

					<BaseAccordion.Panel
						className="accordion-panel"
						keepMounted
						hiddenUntilFound
					>
						<Content value={item.text} />
					</BaseAccordion.Panel>
				</BaseAccordion.Item>
			))}
		</BaseAccordion.Root>
	);
};

export default Accordion;
