'use client';

// 'use client' makes this block also run in the browser: it keeps the chosen amount in state, so the card and the rewards
// follow it.

import { useState } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import MemberCard from '@/modules/members/components/MemberCard/MemberCard';
import AmountPicker from '@/modules/money/components/AmountPicker/AmountPicker';
import RewardTile from '@/modules/money/components/RewardTile/RewardTile';
import { getGivenCents, getGivenTier, START_CHOICE } from '@/modules/money/lib/readAmountChoice';
import { SUPPORTER_REWARDS } from '@/modules/money/lib/supporterTiers';

// The code on the back of the example card: made up, so no stand ever scans it as someone's card.
const EXAMPLE_CARD_TOKEN = 'dac-demo-7f3k9q2m';

// The line under the button, which also shows the way to whoever would rather help than give.
const DonationPickerLine = ({
	// The line about giving.
	note,
	// The question in bold: 'Liever tijd dan geld?'.
	title,
	// The sentence after it.
	text,
	// The link at the end, to Help mee.
	action,
}) => (
	<p className="body is-small donation-picker-line">
		{note && `${note} `}
		{title && <strong>{title}</strong>}
		{text && ` ${text}`}
		{action?.url && (
			<>
				{' '}
				<Link
					value={action.value}
					url={action.url}
					icon="arrow-right"
				/>
			</>
		)}
	</p>
);

/**
 * DonationPicker is the "Donatiekiezer" block, at the top of Steun DAC: why to give, the choice of an amount for Ko-fi,
 * and under it what that amount gives: your member card, which takes the metal edge of the tier, and a tile for each
 * reward, in colour once the amount reaches it. The tiers, their amounts and their rewards come from the code
 * (supporterTiers.js), because the database gives a member their tier by the same amounts.
 */
const DonationPicker = ({
	// The section's colour: Paper ('light') or Butter ('primary'). Defaults to 'light'.
	colorset = 'light',
	// A word above the title: 'Steun DAC'.
	label,
	// The title of the page, one sentence with a full stop: 'Eén keer geven, als je wilt.'.
	title,
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level = 1,
	// One or two sentences under the title.
	intro,
	// The tile of the example member card, as the page stores it. The card is always a plain member's ("Lid") with a made-up
	// code on its back, and it takes the edge and the name of the tier that is chosen.
	// label: A word in a pill above its title: 'Extra'.
	// title: The title of the tile: 'Je kaart glimt mee'.
	// text: The line under it: 'Met de rand van je niveau.'.
	// name: The name on the card: 'Name Surname'.
	// handle: The Discord handle, with the @.
	// favoriteAnime: The favourite anime.
	// visits: How many times the card was scanned at the stand.
	// dragHint: The line under the card that says it can be turned.
	// backHint: The line under the card while its back shows.
	card,
	// The line under the button: 'Eenmalig, via Ko-fi.'.
	note,
	// For someone who would rather help than give, after that line: a question in bold, a sentence and a link to Help mee.
	// Leave it out for none.
	help,
}) => {
	const [choice, setChoice] = useState(START_CHOICE);
	const givenCents = getGivenCents(choice);
	const givenTier = getGivenTier(choice);
	// The tiles stand one level under the block's title.
	const tileLevel = level === 1 ? 2 : 3;

	return (
		<Section
			colorset={colorset}
			size="s"
			className="donation-picker"
		>
			<Container>
				<Columns>
					<Column span={{ desktop: 6 }}>
						{label && (
							<p className="donation-picker-label">{label}</p>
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
							/>
						)}
					</Column>
					<Column
						span={{ desktop: 5 }}
						offset={{ desktop: 7 }}
						className="donation-picker-choice"
					>
						<AmountPicker
							value={choice}
							onValueChange={setChoice}
						/>
						{(note || help?.title) && (
							<DonationPickerLine
								note={note}
								title={help?.title}
								text={help?.text}
								action={help?.action}
							/>
						)}
					</Column>
					<Column span={{ desktop: 5 }}>
						<div
							className="donation-picker-card"
							data-colorset="primary"
						>
							<GoldLines />
							{card.title && (
								<div className="donation-picker-card-head">
									{card.label && (
										<Tag
											value={card.label}
											isPill
										/>
									)}
									<Title
										value={card.title}
										size={3}
										element={`h${tileLevel}`}
									/>
									{card.text && <p className="body is-small">{card.text}</p>}
								</div>
							)}
							<MemberCard
								rank="member"
								rankLabel="Lid"
								name={card.name}
								handle={card.handle}
								favoriteAnime={card.favoriteAnime}
								visits={card.visits}
								cardToken={EXAMPLE_CARD_TOKEN}
								tier={givenTier?.id}
								dragHint={card.dragHint}
								backHint={card.backHint}
								size="m"
								isInteractive
							/>
							{givenTier && (
								<p className={`body is-caption donation-picker-edge is-${givenTier.id}`}>
									{`Extra: een ${givenTier.edge} rand om je kaart`}
								</p>
							)}
						</div>
					</Column>
					<Column span={{ desktop: 7 }}>
						<Columns scroll={{ default: 80 }}>
							{SUPPORTER_REWARDS.map(({ reward, tier }, index) => (
								<Column
									key={reward.picture}
									// Two wide and two narrow tiles, each row the other way round.
									span={{
										tablet: 6,
										desktop: index === 0 || index === 3 ? 7 : 5,
									}}
								>
									<RewardTile
										reward={reward}
										tier={tier}
										memberName={card.name}
										isReached={givenCents >= tier.fromCents}
										level={tileLevel}
										onChoose={() => setChoice({
											...choice,
											option: tier.id,
										})}
									/>
								</Column>
							))}
						</Columns>
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default DonationPicker;
