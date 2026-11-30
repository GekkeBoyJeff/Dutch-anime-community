// PictureSteps is the "Stappen met plaatjes" block: numbered steps, each with a small picture of what you will see,
// such as how to join DAC (the Discord invite, the rules, a chat, the login on the site).

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import StepPicture from '@/materials/components/StepPicture/StepPicture';
import type { StepPictureProps } from '@/materials/components/StepPicture/StepPicture';

// A text link with an arrow under a step, to where you take it ('Inloggen met Discord').
export type PictureStepLink = {
	// The link text.
	value: string;
	// Where the link goes.
	url: string;
};

// One step of joining.
export type PictureStepsItem = {
	// The picture above the step, with its words: what you will see when you take it.
	picture: StepPictureProps;
	// What you do, in a few words: 'Kom op Discord'.
	title: string;
	// One or two sentences about the step.
	text?: string;
	// A link under the text, to where you take the step.
	action?: PictureStepLink;
};

export type PictureStepsProps = {
	// The section's colour, one of the five colorsets. Defaults to Paper ('light').
	colorset?: Colorset;
	// The section head: label, title and intro ('In vier stappen.').
	heading?: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The steps, in order. They are numbered from 1. Defaults to none.
	items?: PictureStepsItem[];
	// An id, so a button can jump to the steps: 'stappen' for 'Zo werkt het' on Word lid. Defaults to none.
	id?: string;
};

const PictureSteps = ({
	colorset = 'light',
	heading,
	level = 2,
	items = [],
	id,
}: PictureStepsProps) => {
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
						className="picture-steps-head"
					/>
				)}

				<Columns className="picture-steps-row">
					{items.map((step, index) => (
						<Column
							key={step.title}
							span={{
								default: 12,
								desktop: 3,
							}}
						>
							<Columns className="picture-steps-step">
								<Column
									span={{
										default: 12,
										tablet: 6,
										desktop: 12,
									}}
								>
									<StepPicture {...step.picture} />
								</Column>
								<Column
									span={{
										default: 12,
										tablet: 6,
										desktop: 12,
									}}
									className="picture-steps-text"
								>
									<span className="picture-steps-number">{index + 1}</span>
									<Title
										value={step.title}
										size={3}
										className="picture-steps-title"
									/>
									{step.text && (
										<Content
											value={step.text}
											size="standard"
											className="picture-steps-description"
										/>
									)}
									{step.action && (
										<Link
											value={step.action.value}
											url={step.action.url}
											icon="arrow-right"
											className="picture-steps-link"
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
