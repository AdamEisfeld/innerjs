import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Runner, BudgetExceededError } from '../../src/index.js';

const examplesDir = join(__dirname, '../../examples');

function loadExample(name: string): string {
	return readFileSync(join(examplesDir, `${name}.script`), 'utf-8');
}

describe('integration: example scripts', () => {
	it('simple-arithmetic: add and product', () => {
		const r = new Runner();
		r.load(loadExample('simple-arithmetic'));
		expect(r.call('add', [2, 3])).toBe(5);
		expect(r.call('product', [4, 5])).toBe(20);
	});

	it('if-else: sign', () => {
		const r = new Runner();
		r.load(loadExample('if-else'));
		expect(r.call('sign', [-10])).toBe(-1);
		expect(r.call('sign', [10])).toBe(1);
		expect(r.call('sign', [0])).toBe(0);
	});

	it('for-sum: sumTo', () => {
		const r = new Runner();
		r.load(loadExample('for-sum'));
		expect(r.call('sumTo', [5])).toBe(15);
		expect(r.call('sumTo', [10])).toBe(55);
	});

	it('array-manual: buildArray', () => {
		const r = new Runner();
		r.load(loadExample('array-manual'));
		expect(r.call('buildArray', [4])).toEqual({ len: 4, first: 0, last: 6 });
	});

	it('object-mutation: makePoint', () => {
		const r = new Runner();
		r.load(loadExample('object-mutation'));
		expect(r.call('makePoint', [3, 4])).toEqual({ x: 3, y: 4, sum: 7 });
	});

	it('recursion-limit: throws BudgetExceededError when depth exceeded', () => {
		const r = new Runner({ budgets: { maxCallDepth: 10 } });
		r.load(loadExample('recursion-limit'));
		expect(() => r.call('go', [])).toThrow(BudgetExceededError);
	});

	it('recursion-limit: works within depth limit', () => {
		const r = new Runner();
		r.load(loadExample('recursion-limit'));
		expect(r.call('recurse', [5])).toBe(5);
	});

	it('instruction-budget: throws when budget exceeded', () => {
		const r = new Runner({ budgets: { maxInstructions: 1000 } });
		r.load(loadExample('instruction-budget'));
		expect(() => r.call('loop', [])).toThrow(BudgetExceededError);
	});
});
