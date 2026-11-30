// MemberCardFan is the "Waaier van ledenkaarten" block: words and buttons on one side and a fan of example member cards
// on the other, to show that every member gets their own card.

import { classNames } from '@/lib/classNames';
import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';

export type MemberCardFanProps = {
	// The section's colour: Paper ('light') on Home and Word lid, White ('white') where the section above is Paper.
	// Defaults to 'light'.
	colorset?: Colorset;
	// A word above the title: 'Jouw kaart'.
	label?: string;
	// One sentence with a full stop: 'Je kaart staat klaar.'.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// One or two sentences under the title.
	intro?: string;
	// One short line under the intro, may contain simple HTML: '<strong>Gratis</strong> voor ieder lid. …'.
	note?: string;
	// The buttons under the text: the main one first ('Maak je kaart'), then an outline one ('Zo werkt het').
	// Buttons without a variant are 'primary'.
	actions?: Action[];
	// Example member cards, shown as a fan: the first stands in the middle, in front; the second leans left behind
	// it and the third right. Show members and supporters only, never a staff rank: a rank is asked for, not
	// earned, so it must not look like something to collect.
	items?: MemberCardProps[];
};

// The positions in the fan, in the order of the cards.
const FAN_POSITIONS = ['is-middle', 'is-left', 'is-right'];

const MemberCardFan = ({
	colorset = 'light',
	label,
	title,
	level = 2,
	intro,
	note,
	actions = [],
	items = [],
}: MemberCardFanProps) => {
	return (
		<Section
			colorset={colorset}
			size="s"
			className="member-card-fan"
		>
			<Container>
				<Columns className="member-card-fan-row">
					<Column
						span={{
							default: 12,
							desktop: 5,
						}}
						className="member-card-fan-text"
					>
						{label && (
							<p className="member-card-fan-label">{label}</p>
						)}
						<Title
							value={title}
							size={1}
							element={`h${level}`}
						/>
						{intro && (
							<Content
								value={intro}
								size="large"
								className="member-card-fan-intro"
							/>
						)}
						{note && (
							<Content
								value={note}
								size="small"
								className="member-card-fan-note"
							/>
						)}
						<Actions
							actions={actions}
							className="member-card-fan-actions"
						/>
					</Column>

					{items.length > 0 && (
						<Column
							span={{
								default: 12,
								desktop: 7,
							}}
						>
							{/* Example cards, an illustration of the words beside them, so a screen reader skips them (aria-hidden). */}
							<div
								className="member-card-fan-fan"
								aria-hidden="true"
							>
								{items.slice(0, FAN_POSITIONS.length).map((card, index) => (
									<MemberCard
										key={`${card.name}-${index}`}
										{...card}
										size="m"
										isInteractive={false}
										className={classNames('member-card-fan-card', FAN_POSITIONS[index])}
									/>
								))}
							</div>
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default MemberCardFan;
