'use client';

// Accordion is a list of questions between thin lines, where each question opens to show its answer: the "Vragen" at
// the bottom of most pages. A plus shows a row can open, a minus that it is open. Base UI handles the keyboard, the
// screen reader attributes and the open and close animation.

// 'use client' makes this component also run in the browser: Base UI keeps which row is open in React state.
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';

// One question and its answer.
export type AccordionItem = {
	// A unique id for this row; the accordion uses it to remember which row is open.
	id: string;
	// The question on the row you click to open it. May contain HTML.
	title: string;
	// The answer that shows when the row is open. May contain HTML.
	text: string;
};

export type AccordionProps = {
	// The rows, top to bottom.
	items: AccordionItem[];
	// The ids of the rows that start open. Defaults to none.
	defaultOpen?: string[];
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Accordion = ({
	items,
	defaultOpen,
	className,
}: AccordionProps) => {
	return (
		<BaseAccordion.Root
			className={classNames('accordion', className)}
			defaultValue={defaultOpen}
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
								className="accordion-title"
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

					{/* The answer stays in the page while closed, so the browser's find-in-page can find it and open the row. */}
					<BaseAccordion.Panel
						className="accordion-panel"
						keepMounted
						hiddenUntilFound
					>
						<Content
							className="accordion-answer"
							value={item.text}
						/>
					</BaseAccordion.Panel>
				</BaseAccordion.Item>
			))}
		</BaseAccordion.Root>
	);
};

export default Accordion;
