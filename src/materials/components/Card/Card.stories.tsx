import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Media from '@/materials/basics/Media/Media';
import { demoImage } from '@/materials/basics/Media/Media.stories';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

import Card from './Card';

const meta: Meta<typeof Card> = {
	title: 'Components/Card',
	component: Card,
	parameters: {
		docs: {
			description: {
				component:
					'The shared card shell: image, heading, body, meta line and footer on one surface. With `url` the whole card becomes one link. Surfaces: standard, `flat`, `panel`, `polaroid` and `bare`.',
			},
		},
	},
	argTypes: {
		variant: {
			control: 'inline-radio',
			options: [undefined, 'flat', 'panel', 'polaroid', 'bare'],
		},
	},
	args: {
		tagline: 'Guide',
		meta: 'Updated today',
	},
	render: (args) => (
		<Card
			{...args}
			header={<Title element="h3" size={4} value="A reusable surface" />}
		>
			<Content size="small" value="The base all card grids build on: image, header, body, meta and footer slots." />
		</Card>
	),
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {};

export const WithMedia: Story = {
	args: {
		tagline: undefined,
	},
	render: (args) => (
		<Card
			{...args}
			image={<Media {...demoImage} alt="" ratio="16by10" />}
			header={<Title element="h3" size={4} value="A reusable surface" />}
		>
			<Content size="small" value="The base all card grids build on: image, header, body, meta and footer slots." />
		</Card>
	),
};

export const WithFooter: Story = {
	render: (args) => (
		<Card
			{...args}
			header={<Title element="h3" size={4} value="A reusable surface" />}
			footer={<Button variant="secondary" url="https://example.com/" value="Lees meer" />}
		>
			<Content size="small" value="The base all card grids build on: image, header, body, meta and footer slots." />
		</Card>
	),
};

export const Polaroid: Story = {
	args: {
		variant: 'polaroid',
		tagline: 'Community',
		meta: undefined,
	},
	render: (args) => (
		<Card
			{...args}
			image={<Media {...demoImage} alt="" ratio="4by3" />}
			header={<Title element="h3" size={4} value="Samen naar DCC" />}
		>
			<Content size="small" value="Met z'n allen naar Dutch Comic Con: cosplay, foto's en veel te veel merch." />
		</Card>
	),
};

export const Clickable: Story = {
	args: {
		url: 'https://example.com/',
		linkLabel: 'Clickable card',
		meta: 'Whole card is one click target',
	},
	render: (args) => (
		<Card
			{...args}
			header={<Title element="h3" size={4} value="Clickable card" />}
		>
			<Content size="small" value="The base all card grids build on: image, header, body, meta and footer slots." />
		</Card>
	),
};

export const WithBadges: Story = {
	render: (args) => (
		<Card
			{...args}
			header={(
				<>
					<Tag value="New" />
					<Title element="h3" size={4} value="Card with a badge header" />
				</>
			)}
		>
			<Content size="small" value="The base all card grids build on: image, header, body, meta and footer slots." />
		</Card>
	),
};

const variants = ['flat', 'panel', 'polaroid', 'bare'] as const;

export const Variants: Story = {
	render: () => (
		<div style={{
			display: 'grid',
			gap: '1.5rem',
			gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
			alignItems: 'start',
		}}>
			{variants.map((variant) => (
				<Card
					key={variant}
					variant={variant}
					tagline={variant}
					image={<Media {...demoImage} alt="" ratio="4by3" />}
					header={<Title element="h3" size={4} value="Surface treatment" />}
				>
					<Content size="small" value="The same slots under each surface." />
				</Card>
			))}
		</div>
	),
};
