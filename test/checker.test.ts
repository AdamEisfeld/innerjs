import { describe, it, expect } from 'vitest';
import { tokenize } from '../src/lexer/lexer.js';
import { parse } from '../src/parser/parser.js';
import { check } from '../src/checker/checker.js';
import { ValidationError } from '../src/errors/validation.js';

function parseAndCheck(source: string) {
	const ast = parse(tokenize(source));
	check(ast);
	return ast;
}

describe('checker', () => {
	it('accepts valid program', () => {
		expect(() => parseAndCheck('let x = 1; function f() { return x; }')).not.toThrow();
	});

	it('rejects NaN literal', () => {
		const ast = parse(tokenize('let x = 1;'));
		(ast.body[0] as { value: { value: number } }).value.value = Number.NaN;
		expect(() => check(ast)).toThrow(ValidationError);
	});

	it('rejects Infinity literal', () => {
		const ast = parse(tokenize('let x = 1;'));
		(ast.body[0] as { value: { value: number } }).value.value = Number.POSITIVE_INFINITY;
		expect(() => check(ast)).toThrow(ValidationError);
	});
});
