// Tests for what is wrong with the address of a page (findPathProblem.js), which must refuse what the database refuses
// (private.is_page_address) before anything is saved.

import { describe, expect, it } from 'vitest';

import { findPathProblem } from './findPathProblem';

const WRONG_SHAPE = 'Alleen kleine letters en cijfers, met een streepje ertussen, en een / tussen twee delen.';

describe('findPathProblem', () => {
	it('takes Home, a page and a page under a page', () => {
		expect(findPathProblem('/', [])).toBeUndefined();
		expect(findPathProblem('/over-dac', [])).toBeUndefined();
		expect(findPathProblem('/over-dac/geschiedenis-2026', [])).toBeUndefined();
	});

	it.each(['', 'over-dac', '/Over-dac', '/over dac', '/over-', '/over--dac', '/-over', '/over/', '/over//dac', '/café'])('refuses the shape of %j', (path) => {
		expect(findPathProblem(path, [])).toBe(WRONG_SHAPE);
	});

	it('takes 80 characters and refuses 81', () => {
		expect(findPathProblem(`/${'a'.repeat(79)}`, [])).toBeUndefined();
		expect(findPathProblem(`/${'a'.repeat(80)}`, [])).toBe('Hooguit 80 tekens.');
	});

	it('names the shape before the length', () => {
		expect(findPathProblem(`/${'A'.repeat(80)}`, [])).toBe(WRONG_SHAPE);
	});

	it.each([
		['/dashboard', '/dashboard is van de site zelf. Kies een ander adres.'],
		['/login', '/login is van de site zelf. Kies een ander adres.'],
		['/voorbeeld', '/voorbeeld is van de site zelf. Kies een ander adres.'],
		['/enquete', '/enquete is van de site zelf. Kies een ander adres.'],
		['/e', '/e is van de site zelf. Kies een ander adres.'],
		['/account-verwijderd', '/account-verwijderd is van de site zelf. Kies een ander adres.'],
		['/media', '/media is van de site zelf. Kies een ander adres.'],
		['/downloads', '/downloads is van de site zelf. Kies een ander adres.'],
		['/404', '/404 is van de site zelf. Kies een ander adres.'],
	])('refuses %j, a first part the site has itself', (path, problem) => {
		expect(findPathProblem(path, [])).toBe(problem);
	});

	it('refuses a first part the site has itself with more after it', () => {
		expect(findPathProblem('/media/logo', [])).toBe('/media is van de site zelf. Kies een ander adres.');
	});

	it('takes a page that only starts like a part of the site', () => {
		expect(findPathProblem('/enquetes', [])).toBeUndefined();
		expect(findPathProblem('/over/dashboard', [])).toBeUndefined();
	});

	it('takes /events and /nieuws themselves, and refuses a page under them', () => {
		expect(findPathProblem('/events', [])).toBeUndefined();
		expect(findPathProblem('/nieuws', [])).toBeUndefined();
		expect(findPathProblem('/events/zomer', [])).toBe('Onder /events maakt de site zelf de pagina\'s. Kies een ander adres.');
		expect(findPathProblem('/nieuws/zomer', [])).toBe('Onder /nieuws maakt de site zelf de pagina\'s. Kies een ander adres.');
	});

	it('refuses an address another page has, and only that one', () => {
		expect(findPathProblem('/over-dac', ['/agenda', '/over-dac'])).toBe('Een andere pagina heeft dit adres al.');
		expect(findPathProblem('/over-dac/team', ['/over-dac'])).toBeUndefined();
	});
});
