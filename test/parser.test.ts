import { describe, it, expect } from 'vitest';
import { tokenize } from '../src/lexer/lexer.js';
import { parse } from '../src/parser/parser.js';
import { ParseError } from '../src/errors/parse.js';

function parseSource(source: string) {
	return parse(tokenize(source));
}

describe('parser', () => {
	it('parses precedence: multiplication over addition', () => {
		const ast = parseSource('1 + 2 * 3;');
		expect(ast.body).toHaveLength(1);
		const stmt = ast.body[0]!;
		expect(stmt.kind).toBe('ExpressionStatement');
		if (stmt.kind === 'ExpressionStatement') {
			expect(stmt.expression.kind).toBe('Binary');
			if (stmt.expression.kind === 'Binary') {
				expect(stmt.expression.op).toBe('+');
				expect(stmt.expression.right.kind).toBe('Binary');
				if (stmt.expression.right.kind === 'Binary') {
					expect(stmt.expression.right.op).toBe('*');
				}
			}
		}
	});

	it('parses precedence: comparison and logical and', () => {
		const ast = parseSource('a === b && c;');
		expect(ast.body[0]!.kind).toBe('ExpressionStatement');
		const expr = (ast.body[0] as { expression: { kind: string; op?: string; left?: { kind: string } } }).expression;
		expect(expr.kind).toBe('Binary');
		expect(expr.op).toBe('&&');
		expect(expr.left!.kind).toBe('Binary');
	});

	it('parses if/else', () => {
		const ast = parseSource('if (x) { let a = 1; } else { let a = 2; }');
		expect(ast.body[0]!.kind).toBe('If');
		const ifStmt = ast.body[0] as { kind: string; alternate?: { kind: string } };
		expect(ifStmt.alternate!.kind).toBe('Block');
	});

	it('parses for loop', () => {
		const ast = parseSource('for (let i = 0; i < 10; i = i + 1) { }');
		expect(ast.body[0]!.kind).toBe('For');
		const forStmt = ast.body[0] as { init: { name: string }; test: { kind: string }; update: { kind: string } };
		expect(forStmt.init.name).toBe('i');
		expect(forStmt.test.kind).toBe('Binary');
		expect(forStmt.update.kind).toBe('Assignment');
	});

	it('parses function declaration', () => {
		const ast = parseSource('function add(a, b) { return a + b; }');
		expect(ast.body[0]!.kind).toBe('FunctionDeclaration');
		const fn = ast.body[0] as { name: string; params: string[] };
		expect(fn.name).toBe('add');
		expect(fn.params).toEqual(['a', 'b']);
	});

	it('throws on missing semicolon', () => {
		expect(() => parseSource('let x = 1')).toThrow(ParseError);
	});
});
