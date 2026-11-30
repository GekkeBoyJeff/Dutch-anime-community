import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import Slider from './Slider';

const meta: Meta<typeof Slider> = {
	title: 'Forms/Slider',
	component: Slider,
	parameters: {
		docs: {
			description: {
				component:
					'A handle on a track for picking a number, or two handles for a range. Give it a name with ariaLabel.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Slider>;

export const Default: Story = {
	args: {
		ariaLabel: 'Volume',
		defaultValue: 40,
		min: 0,
		max: 100,
		step: 1,
	},
};

export const WithValue: Story = {
	...Default,
	args: {
		...Default.args,
		isValueShown: true
	}
};

export const Stepped: Story = {
	...Default,
	args: {
		...Default.args,
		step: 10,
		defaultValue: 50,
		isValueShown: true
	}
};

export const SliderSelection: Story = {
	...Default,
	args: {
		...Default.args,
		ariaLabel: 'Price range',
		defaultValue: [25, 75],
		isValueShown: true,
	},
};

export const Controlled: Story = {
	...Default,
	render: function Render(args) {
		const [value, setValue] = useState<number | number[]>(30);

		return <Slider {...args} value={value} onValueChange={setValue} isValueShown />;
	},
};
