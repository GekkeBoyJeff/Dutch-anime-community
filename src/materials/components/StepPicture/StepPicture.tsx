// StepPicture is a small picture of what you will see at one step of joining DAC ("Word lid"), drawn as the real thing:
// the Discord invite, the rules with the roles to pick, a chat in #general, or the login on the site. Each step has its
// own tint, so the four read as a row.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { Colorset } from '@/materials/basics/Section/Section';
import ChatMessage from '@/materials/components/ChatMessage/ChatMessage';

// The four steps of joining DAC, in order: the invite to the Discord server, the rules and the roles you pick, a
// chat in #general, and logging in on the site for your member card.
export type JoinStep = 'invite' | 'rules' | 'general' | 'login';

// A role in the rules step, and whether the picture shows it picked.
export type StepPictureRole = {
	// The role's name: 'Anime'.
	name: string;
	// Shows the role picked, with a tick. Defaults to false.
	isPicked?: boolean;
};

// One message in the #general step.
export type StepPictureMessage = {
	// Who wrote it: 'Name Surname'.
	name: string;
	// What they wrote.
	text: string;
};

// Step 1: the invite to the Discord server.
export type StepPictureInvite = {
	// Which step this is.
	step: 'invite';
	// The server's name: 'Dutch Anime Community'.
	server: string;
	// How many are online: '1.000+ online'.
	online: string;
	// How many members there are: '4.500+ leden'.
	members: string;
	// The words on the button: 'Lid worden'.
	button: string;
};

// Step 2: the rules, the box to tick and the roles to pick.
export type StepPictureRules = {
	// Which step this is.
	step: 'rules';
	// The channel: '# regels'.
	channel: string;
	// The first rules: 'Wees aardig, ook als grap.'.
	rules: string[];
	// The line beside the ticked box: 'Ik heb de regels gelezen'.
	agreement: string;
	// The question above the roles: 'Kies je rollen'.
	question: string;
	// The roles to pick from, some of them shown picked.
	roles: StepPictureRole[];
};

// Step 3: a chat in #general, someone asks and a newcomer answers.
export type StepPictureGeneral = {
	// Which step this is.
	step: 'general';
	// The channel: '# general'.
	channel: string;
	// The chat, top to bottom.
	messages: StepPictureMessage[];
};

// Step 4: logging in on the site for your member card.
export type StepPictureLogin = {
	// Which step this is.
	step: 'login';
	// The site's address: 'dutchanimecommunity.nl'.
	address: string;
	// The title: 'Log in op de site'.
	title: string;
	// The line under the title: 'Met je Discord-account. Je kaart staat dan klaar.'.
	text: string;
	// The words on the Discord button: 'Inloggen met Discord'.
	button: string;
};

// Which step to draw (see JoinStep), with the words of that picture.
export type StepPictureProps = StepPictureInvite | StepPictureRules | StepPictureGeneral | StepPictureLogin;

// Two steps sit on a colour surface of their own: #general on the 'primary' colorset (light yellow), the login on
// 'secondary' (light beige). The other two get a tint.
const STEP_COLORSETS: Partial<Record<JoinStep, Colorset>> = {
	general: 'primary',
	login: 'secondary',
};

const StepPicture = (props: StepPictureProps) => {
	const { step } = props;

	// Hidden from screen readers: the picture sits above the step's title and text, which say the same in words.
	return (
		<div
			className={classNames('step-picture', `is-${step}`)}
			data-colorset={STEP_COLORSETS[step]}
			aria-hidden="true"
		>
			{props.step === 'invite' && (
				<div
					className="step-picture-card"
					data-colorset="white"
				>
					<div className="step-picture-server">
						<Media
							variant="plain"
							src="/media/dac-logo.svg"
							alt=""
							size={48}
							ratio="1by1"
							className="step-picture-server-logo"
						/>
						<div>
							<p className="step-picture-server-name">{props.server}</p>
							<p className="step-picture-server-counts">
								<span className="step-picture-status is-online">{props.online}</span>
								<span className="step-picture-status">{props.members}</span>
							</p>
						</div>
					</div>
					<span className="step-picture-button is-action">{props.button}</span>
				</div>
			)}

			{props.step === 'rules' && (
				<div
					className="step-picture-card"
					data-colorset="white"
				>
					<p className="step-picture-channel">{props.channel}</p>
					<ol className="step-picture-rules">
						{props.rules.map((rule) => (
							<li key={rule}>{rule}</li>
						))}
					</ol>
					<p className="step-picture-check">
						<span className="step-picture-checkbox">
							<Icon name="check" />
						</span>
						{props.agreement}
					</p>
					<p className="step-picture-question">{props.question}</p>
					<p className="step-picture-roles">
						{props.roles.map((role) => (
							<span
								key={role.name}
								className={classNames('step-picture-role', role.isPicked && 'is-picked')}
							>
								{role.isPicked && <Icon name="check" />}
								{role.name}
							</span>
						))}
					</p>
				</div>
			)}

			{props.step === 'general' && (
				<div className="step-picture-chat">
					<p className="step-picture-channel">{props.channel}</p>
					{/* The messages are white on the yellow surface, so they take the white colour set; the list itself
					    stays see-through (StepPicture.scss). */}
					<div
						className="step-picture-messages"
						data-colorset="white"
					>
						{props.messages.map((message) => (
							<ChatMessage
								key={message.text}
								name={message.name}
								text={message.text}
								className="step-picture-message"
							/>
						))}
					</div>
				</div>
			)}

			{props.step === 'login' && (
				<div
					className="step-picture-card"
					data-colorset="white"
				>
					{/* A div, not a p: the logo is a <figure>, which a <p> may not hold. */}
					<div className="step-picture-site">
						<Media
							variant="plain"
							src="/media/dac-logo.svg"
							alt=""
							size={32}
							ratio="1by1"
							className="step-picture-site-logo"
						/>
						{props.address}
					</div>
					<p className="step-picture-login-title">{props.title}</p>
					<p className="step-picture-login-text">{props.text}</p>
					<span className="step-picture-button is-discord">
						<Icon name="discord" />
						{props.button}
					</span>
				</div>
			)}
		</div>
	);
};

export default StepPicture;
