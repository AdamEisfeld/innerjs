import { describe, it, expect } from 'vitest';
import { tokenize } from '../src/lexer/lexer.js';
import { parse } from '../src/parser/parser.js';
import { check } from '../src/checker/checker.js';
import { run, evaluateExpression } from '../src/vm/interpreter.js';
import { Environment } from '../src/vm/environment.js';
import { BudgetExceededError } from '../src/errors/budget.js';
import { RuntimeError, TypeError as ScriptTypeError } from '../src/errors/runtime.js';

function runSource(source: string, budgets?: { maxInstructions?: number; maxCallDepth?: number; maxArrayLength?: number }) {
	const ast = parse(tokenize(source));
	check(ast);
	const env = new Environment();
	return run(ast, env, { budgets });
}

describe('vm', () => {
	it('evaluates arithmetic', () => {
		const ast = parse(tokenize('let x = 1 + 2 * 3;'));
		check(ast);
		const env = new Environment();
		run(ast, env);
		expect(env.get('x')).toBe(7);
	});

	it('scoping: block scope', () => {
		runSource('let x = 1; { let x = 2; } let y = x;');
		const ast = parse(tokenize('let x = 1; { let x = 2; } let y = x;'));
		check(ast);
		const env = new Environment();
		run(ast, env);
		expect(env.get('y')).toBe(1);
	});

	it('function call and return', () => {
		const ast = parse(tokenize('function id(a) { return a; } let r = id(42);'));
		check(ast);
		const env = new Environment();
		run(ast, env);
		expect(env.get('r')).toBe(42);
	});

	it('recursion depth limit', () => {
		const source = `
			function recurse(n) {
				if (n <= 0) { return 0; }
				return 1 + recurse(n - 1);
			}
			let r = recurse(5);
		`;
		const ast = parse(tokenize(source));
		check(ast);
		const env = new Environment();
		run(ast, env, { budgets: { maxCallDepth: 100 } });
		expect(env.get('r')).toBe(5);
	});

	it('throws when call depth exceeded', () => {
		const source = `
			function recurse(n) {
				if (n <= 0) { return 0; }
				return 1 + recurse(n - 1);
			}
			let r = recurse(200);
		`;
		const ast = parse(tokenize(source));
		check(ast);
		const env = new Environment();
		expect(() => run(ast, env, { budgets: { maxCallDepth: 5 } })).toThrow(BudgetExceededError);
	});

	it('instruction budget', () => {
		const source = `
			let s = 0;
			for (let i = 0; i < 1000; i = i + 1) {
				s = s + 1;
			}
			let r = s;
		`;
		const ast = parse(tokenize(source));
		check(ast);
		const env = new Environment();
		expect(() => run(ast, env, { budgets: { maxInstructions: 100 } })).toThrow(BudgetExceededError);
	});

	it('array and object limits', () => {
		const ast = parse(tokenize('let a = [1, 2, 3];'));
		check(ast);
		const env = new Environment();
		run(ast, env, { budgets: { maxArrayLength: 10 } });
		expect(env.get('a')).toEqual([1, 2, 3]);
		const big = parse(tokenize('let a = [1, 2, 3, 4, 5];'));
		check(big);
		const env2 = new Environment();
		expect(() => run(big, env2, { budgets: { maxArrayLength: 2 } })).toThrow(BudgetExceededError);
	});

	it('missing property returns null', () => {
		const ast = parse(tokenize('let o = { a: 1 }; let x = o.b;'));
		check(ast);
		const env = new Environment();
		run(ast, env);
		expect(env.get('x')).toBe(null);
	});

	it('type error: call non-function', () => {
		const ast = parse(tokenize('let x = 1; let r = x(2);'));
		check(ast);
		const env = new Environment();
		expect(() => run(ast, env)).toThrow(ScriptTypeError);
	});
});
