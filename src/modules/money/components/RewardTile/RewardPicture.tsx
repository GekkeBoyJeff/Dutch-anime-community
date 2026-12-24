import type { CSSProperties } from 'react';

import Icon from '@/materials/basics/Icon/Icon';
import ChatMessage from '@/materials/components/ChatMessage/ChatMessage';
import type { SupporterReward } from '@/modules/money/lib/supporterTiers';

type RewardPictureProps = {
	picture: SupporterReward['picture'];
	// The name on the example card, which the picture writes in colour.
	memberName: string;
};

// The colours a supporter can give their name on Discord: seven hues, from light to dark.
const NAME_COLOURS = [
	'#f1a7b4', '#f1bda7', '#f1dba7', '#c0f1a7', '#a7f1d8', '#a7d2f1', '#caa7f1',
	'#ea7b8e', '#ea9c7b', '#eac97b', '#a0ea7b', '#7beac5', '#7bbcea', '#af7bea',
	'#e25068', '#e27c50', '#e2b650', '#81e250', '#50e2b1', '#50a5e2', '#9450e2',
	'#db2442', '#db5b24', '#dba424', '#61db24', '#24db9e', '#248fdb', '#7924db',
	'#af1d35', '#af491d', '#af831d', '#4eaf1d', '#1daf7e', '#1d72af', '#611daf',
];

// The one of them the example name has.
const CHOSEN_COLOUR = '#ea7b8e';

// The premium roles, each with the two colours its name runs between.
const PREMIUM_ROLES = [
	{
		name: '@Sunset',
		from: '#e8609e',
		to: '#f6c35a',
	},
	{
		name: '@Hello Kitty',
		from: '#ff4fa0',
		to: '#ffb4d6',
	},
	{
		name: '@Blue Bird',
		from: '#5aa8e0',
		to: '#b9e4ff',
	},
	{
		name: '@Deku',
		from: '#2f9e6a',
		to: '#8beac0',
	},
	{
		name: '@Ryuko',
		from: '#e0303a',
		to: '#f3a08e',
	},
	{
		name: '@Cute Pastel',
		from: '#c9a0f0',
		to: '#f7c2de',
	},
	{
		name: '@Koning Willie',
		from: '#f08a16',
		to: '#ffc870',
	},
	{
		name: '@Black Pink',
		from: '#b8b0b4',
		to: '#f0127a',
	},
	{
		name: '@Bad Apple',
		from: '#ffffff',
		to: '#7a7376',
	},
];

const VOICE_CHATS = ['Lounge', 'Anime-avond'];

/**
 * RewardPicture is the small picture of one reward in its tile, as it looks on Discord: a name in colour with the 35
 * colours there are, the voice chats with one of your own, Amelia who answers your command, or the names of the premium
 * roles. It is an example, so a screen reader skips it: the words of the tile say what it is.
 */
const RewardPicture = ({
	picture,
	memberName,
}: RewardPictureProps) => {
	if (picture === 'roles') {
		return (
			<div
				className="reward-picture is-roles"
				aria-hidden="true"
			>
				{PREMIUM_ROLES.map((role) => (
					<span
						key={role.name}
						className="reward-picture-role"
						style={{
							'--reward-from': role.from,
							'--reward-to': role.to,
						} as CSSProperties}
					>
						{role.name}
					</span>
				))}
			</div>
		);
	}

	return (
		<div
			className={`reward-picture is-${picture}`}
			data-colorset="dark"
			aria-hidden="true"
		>
			{picture === 'colours' && (
				<>
					<div className="reward-picture-message">
						<p
							className="body is-small reward-picture-name"
							style={{ '--reward-colour': CHOSEN_COLOUR } as CSSProperties}
						>
							<strong>{memberName}</strong>
							<Icon name="sparkle" />
						</p>
						<p className="body is-caption">Kijk, mijn naam heeft nu een kleur.</p>
					</div>
					<div className="reward-picture-colours">
						{NAME_COLOURS.map((colour) => (
							<span
								key={colour}
								className="reward-picture-colour"
								style={{ '--reward-colour': colour } as CSSProperties}
							/>
						))}
					</div>
				</>
			)}
			{picture === 'voice' && (
				<>
					<p className="body is-caption">Voice chats</p>
					{VOICE_CHATS.map((chat) => (
						<p
							key={chat}
							className="body is-small reward-picture-chat"
						>
							<Icon name="volume" />
							{chat}
						</p>
					))}
					<p className="body is-small reward-picture-chat is-own">
						<Icon name="volume" />
						Jouw kanaal
					</p>
				</>
			)}
			{picture === 'command' && (
				<>
					<ChatMessage
						name="Amelia"
						avatar={{ src: '/media/amelia-zwaait.webp' }}
						text="Iedereen zwaaien!"
						isBot
					/>
					<p className="body is-small reward-picture-command">
						<span>/zwaai</span>
					</p>
				</>
			)}
		</div>
	);
};

export default RewardPicture;
