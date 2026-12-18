// What: the tag "Staff ziet dit" beside what the staff of a convention's editions reads: a part of Praktisch, a document.
// Why: Praktisch and Documenten both mark what the staff reads, and the tag must look the same in both.
// Use: tag: part.isForStaff ? STAFF_TAG : undefined

import type { TagProps } from '@/materials/basics/Tag/Tag';

export const STAFF_TAG: TagProps = {
	value: 'Staff ziet dit',
	tone: 'good-text',
	icon: 'eye',
};
