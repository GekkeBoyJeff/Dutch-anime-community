import { FACES, THREE_FACES } from '@/materials/materialsStoryData';

import AvatarStack from './AvatarStack';

const meta = {
	title: 'Components/AvatarStack',
	component: AvatarStack,
};

export default meta;

export const Default = {
	args: {
		items: FACES,
		value: 'Name Surname, Name Surname en 22 anderen gaan',
	},
};

// With more people than faces: how many more stand after the faces, as in the question before taking access away.
export const WithMore = {
	args: {
		items: THREE_FACES,
		moreCount: 20,
		value: '23 mensen zien Evenementen niet meer',
	},
};
