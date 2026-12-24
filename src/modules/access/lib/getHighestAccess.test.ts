// Tests for who keeps access to a module through another role (getHighestAccess.ts), counted as
// private.member_access_level() counts it: the highest cell of the member's rank and of each of their internal roles.

import { describe, expect, it } from 'vitest';

import type { Access, InternalRole, Rank } from '@/lib/ranksAndRoles';
import type { AccessCell } from '@/modules/access/data/access';

import { getHighestAccess } from './getHighestAccess';

// One cell of the table module_access: what a rank or an internal role gets in a module. Its id counts for nothing here.
const buildCell = (module: AccessCell['module'], access: Access, holder: { rank?: Rank; role?: InternalRole }): AccessCell => ({
	id: 0,
	module,
	access,
	rank: holder.rank ?? null,
	internal_role: holder.role ?? null,
});

describe('getHighestAccess', () => {
	it('gives no access, through nobody, without a cell', () => {
		expect(getHighestAccess([], 'events', { roles: [] })).toEqual({ access: 'none', via: [] });
	});

	it('takes the highest cell of the rank and the roles held, in that module only', () => {
		const cells = [
			buildCell('events', 'read', { rank: 'yakuza' }),
			buildCell('events', 'edit', { role: 'editor' }),
			buildCell('content', 'edit', { rank: 'yakuza' }),
			buildCell('events', 'edit', { rank: 'oyabun' }),
			buildCell('events', 'edit', { role: 'treasurer' }),
		];

		expect(getHighestAccess(cells, 'events', { rank: 'yakuza', roles: ['editor'] })).toEqual({ access: 'edit', via: ['Redacteur'] });
	});

	it('names every rank and role that gives the highest, in the order of the cells, and none of a lower one', () => {
		const treasurerReads = buildCell('events', 'read', { role: 'treasurer' });
		const editorReads = buildCell('events', 'read', { role: 'editor' });
		const cells = [treasurerReads, buildCell('events', 'edit', { role: 'web_developer' }), editorReads, buildCell('events', 'edit', { rank: 'yakuza' })];

		expect(getHighestAccess(cells, 'events', { rank: 'yakuza', roles: ['treasurer', 'web_developer', 'editor'] })).toEqual({
			access: 'edit',
			via: ['Web-developer', 'Yakuza'],
		});
		expect(getHighestAccess([treasurerReads, editorReads], 'events', { roles: ['treasurer', 'editor'] })).toEqual({
			access: 'read',
			via: ['Penningmeester', 'Redacteur'],
		});
	});

	it('names nobody for a cell that gives nothing', () => {
		expect(getHighestAccess([buildCell('events', 'none', { rank: 'member' })], 'events', { rank: 'member', roles: [] })).toEqual({ access: 'none', via: [] });
	});

	it('counts only the roles when the rank is left out', () => {
		const cells = [buildCell('money', 'edit', { rank: 'oyabun' }), buildCell('money', 'read', { role: 'treasurer' })];

		expect(getHighestAccess(cells, 'money', { roles: ['treasurer'] })).toEqual({ access: 'read', via: ['Penningmeester'] });
	});
});
