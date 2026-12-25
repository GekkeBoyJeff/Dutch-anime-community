import { buildFinishCardUrl, FINISH_CARD_URL } from '@/lib/urls/buildOwnUrls';
import Button from '@/materials/basics/Button/Button';
import StepBar from '@/materials/basics/StepBar/StepBar';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { CardStep } from '@/modules/me/lib/cardSteps';

export type CardStepsLeftProps = {
	// The steps still to do, in order.
	items: CardStep[];
	// How many steps the card has in all.
	count: number;
};

const TITLE = 'Maak je kaart af';

/**
 * CardStepsLeft is "Maak je kaart af" on Start, for whoever pressed "Later": how many steps of their card are still to
 * do, each one a way back into it, and the button that goes on where they were.
 */
const CardStepsLeft = ({
	items,
	count,
}: CardStepsLeftProps) => (
	<Card ariaLabel={TITLE}>
		<div
			className="card-steps-left"
			data-colorset="white"
		>
			<div className="card-steps-left-head">
				<div>
					<Title
						value={TITLE}
						size="card"
					/>
					<p className="body is-small">{items.length === 1 ? 'Nog 1 stap' : `Nog ${items.length} stappen`}</p>
				</div>
				<StepBar
					value={count - items.length}
					count={count}
				/>
			</div>
			<ul className="card-steps-left-list">
				{items.map((step) => (
					<ListItem
						key={step.key}
						icon={step.icon}
						title={step.label}
						url={buildFinishCardUrl(step.place)}
						trailingIcon="chevron-right"
					/>
				))}
			</ul>
			<Button
				value="Verder waar je was"
				url={FINISH_CARD_URL}
			/>
		</div>
	</Card>
);

export default CardStepsLeft;
