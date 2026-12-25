import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';

import StepPicture from './StepPicture/StepPicture';

/**
 * PictureSteps is the "Stappen met plaatjes" block: numbered steps, each with a small picture of what you will see,
 * such as how to join DAC (the Discord invite, the rules, a chat, the login on the site).
 */
const PictureSteps = ({
	// The section's colour, one of the colorsets. Defaults to Paper ('light').
	colorset = 'light',
	// The section head: label, title and intro ('In vier stappen.').
	heading,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level = 2,
	// The steps of joining, in order. They are numbered from 1.
	// picture: The picture above the step, with its words: what you will see when you take it.
	// title: What you do, in a few words: 'Kom op Discord'.
	// text: One or two sentences about the step.
	// action: A text link with an arrow under the text, to where you take the step ('Inloggen met Discord').
	//   value: The link text.
	//   url: Where the link goes.
	items = [],
	// An id, so a button can jump to the steps: 'stappen' for 'Zo werkt het' on Word lid.
	id,
}) => {
	return (
		<Section
			id={id}
			colorset={colorset}
			className="picture-steps"
		>
			<Container>
				{heading && (
					<SectionHead
						{...heading}
						level={level}
					/>
				)}

				<Columns>
					{items.map((step, index) => (
						<Column
							key={step.title}
							span={{ desktop: 3 }}
						>
							<Columns>
								<Column
									span={{
										tablet: 6,
										desktop: 12,
									}}
								>
									<StepPicture {...step.picture} />
								</Column>
								<Column
									span={{
										tablet: 6,
										desktop: 12,
									}}
									className="picture-steps-text"
								>
									<span className="picture-steps-number">{index + 1}</span>
									<Title
										value={step.title}
										size={3}
									/>
									{step.text && (
										<Content
											value={step.text}
											size="standard"
										/>
									)}
									{step.action && (
										<Link
											value={step.action.value}
											url={step.action.url}
											icon="arrow-right"
										/>
									)}
								</Column>
							</Columns>
						</Column>
					))}
				</Columns>
			</Container>
		</Section>
	);
};

export default PictureSteps;
