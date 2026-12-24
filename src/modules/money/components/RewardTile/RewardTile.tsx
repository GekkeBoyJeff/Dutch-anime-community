import { classNames } from '@/lib/classNames';
import { formatPrice } from '@/lib/formatEuros';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import type { SupporterReward, SupporterTier } from '@/modules/money/lib/supporterTiers';

import RewardPicture from './RewardPicture';

export type RewardTileProps = {
	// What it is, with its picture.
	reward: SupporterReward;
	// The lowest tier that gets it.
	tier: SupporterTier;
	// The name on the example card beside it, for the picture.
	memberName: string;
	// Whether the amount someone chose gives it.
	isReached: boolean;
	// The heading level of its title: one under the title of the block it stands in. Defaults to 2.
	level?: 2 | 3;
	// Called when it is pressed, to choose its tier.
	onChoose: () => void;
};

/**
 * RewardTile is one thing a supporter gets, on "Steun DAC": from which tier, its title and a sentence, and a picture of
 * it. Once the amount someone chose reaches that tier it stands in colour with a check; before that it is grey and says
 * from which amount. A press anywhere on it chooses its tier.
 */
const RewardTile = ({
	reward,
	tier,
	memberName,
	isReached,
	level = 2,
	onChoose,
}: RewardTileProps) => {
	const price = formatPrice(tier.fromCents);
	// The premium roles light up on the dark surface, as they do on Discord.
	const isDark = isReached && reward.picture === 'roles';

	return (
		<article
			className={classNames('reward-tile', `is-${reward.picture}`, isReached && 'is-reached')}
			data-colorset={isDark ? 'dark' : 'white'}
		>
			<div className="reward-tile-top">
				<Tag
					value={`${tier.name} ${reward.otherWay ?? price}`}
					isPill
				/>
				{isReached ? (
					<>
						<IconMark
							icon="check"
							size="xs"
							tone={isDark ? 'default' : 'dark'}
						/>
						<VisuallyHidden value="Krijg je" />
					</>
				) : (
					<span className="body is-caption reward-tile-from">
						<Icon name="lock" />
						{`Vanaf ${price}`}
					</span>
				)}
			</div>
			<Title
				value={reward.title}
				size={3}
				element={`h${level}`}
			/>
			<p className="body is-small reward-tile-text">{reward.text}</p>
			<RewardPicture
				picture={reward.picture}
				memberName={memberName}
			/>
			<Interactive
				className="reward-tile-choose"
				ariaLabel={`${reward.title}: kies ${tier.name}, ${price}`}
				onClick={onChoose}
			/>
		</article>
	);
};

export default RewardTile;
