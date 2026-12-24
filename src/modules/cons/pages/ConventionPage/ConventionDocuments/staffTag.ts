// What: the tag "Staff ziet dit" beside a document that the staff of its edition reads.
// Why: Documenten marks per document what the staff reads, with the same tag on every document that has it.
// Use: tag: document.isForStaff ? STAFF_TAG : undefined

import type { TagProps } from '@/materials/basics/Tag/Tag';

export const STAFF_TAG: TagProps = {
	value: 'Staff ziet dit',
	tone: 'good-text',
	icon: 'eye',
};
