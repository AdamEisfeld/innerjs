import { describe, it, expect } from 'vitest';
import { Runner, RuntimeError } from '../src/index.js';

describe('runner', () => {
	it('load and call function', () => {
		const r = new Runner();
		r.load(`
			function add(a, b) {
				return a + b;
			}
		`);
		expect(r.call('add', [1, 2])).toBe(3);
	});

	it('listFunctions returns declared names', () => {
		const r = new Runner();
		r.load(`
			function foo() { return 1; }
			function bar() { return 2; }
		`);
		const names = r.listFunctions();
		expect(names).toContain('foo');
		expect(names).toContain('bar');
		expect(names).toHaveLength(2);
	});

	it('evalExpr evaluates expression', () => {
		const r = new Runner();
		r.load('let x = 10;');
		expect(r.evalExpr('1 + 2')).toBe(3);
		expect(r.evalExpr('x + 1')).toBe(11);
	});

	it('load resets state', () => {
		const r = new Runner();
		r.load('function first() { return 1; }');
		expect(r.listFunctions()).toEqual(['first']);
		r.load('function second() { return 2; }');
		expect(r.listFunctions()).toEqual(['second']);
	});

	it('throws on unknown function', () => {
		const r = new Runner();
		r.load('function foo() { return 1; }');
		expect(() => r.call('bar', [])).toThrow(RuntimeError);
	});

	it('throws when no program loaded', () => {
		const r = new Runner();
		expect(() => r.call('foo', [])).toThrow(RuntimeError);
	});
});
