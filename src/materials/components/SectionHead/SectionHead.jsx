import { classNames } from '@/lib/classNames';
import Actions from '@/materials/basics/Actions/Actions';
import Content from '@/materials/basics/Content/Content';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';

/**
 * SectionHead is the head every section of the site opens with: a label (the word from the menu), a title of one
 * sentence and an intro, under each other. A link or the one button of a page head sits under the intro; every other
 * button goes under the section's content. It takes the width it is given, up to a readable line, so in a narrow column
 * beside its content it fills that column.
 */
const SectionHead = ({
	label,
	title,
	intro,
	link,
	action,
	level = 2,
	size = 1,
	className,
}) => {
	return (
		<div className={classNames('section-head', className)}>
			<div className="section-head-title">
				{label && (
					<p className="section-head-label">{label}</p>
				)}
				<Title
					value={title}
					size={size}
					element={`h${level}`}
				/>
			</div>

			{(intro || link || action) && (
				<div className="section-head-body">
					{intro && (
						<Content
							value={intro}
							size="large"
						/>
					)}
					{link && (
						<Link
							value={link.value}
							url={link.url}
							icon="arrow-right"
						/>
					)}
					{action && <Actions actions={[action]} />}
				</div>
			)}
		</div>
	);
};

export default SectionHead;
