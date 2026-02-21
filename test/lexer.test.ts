import { describe, it, expect } from 'vitest';
import { tokenize } from '../src/lexer/lexer.js';
import { TokenKind } from '../src/lexer/tokens.js';
import { ParseError } from '../src/errors/parse.js';

describe('lexer', () => {
	it('tokenizes numbers', () => {
		const tokens = tokenize('42');
		expect(tokens).toHaveLength(2);
		expect(tokens[0]).toMatchObject({ kind: TokenKind.Number, value: 42 });
		expect(tokens[1].kind).toBe(TokenKind.EOF);
	});

	it('tokenizes strings', () => {
		const tokens = tokenize('"hello"');
		expect(tokens[0]).toMatchObject({ kind: TokenKind.String, value: 'hello' });
	});

	it('tokenizes identifiers and keywords', () => {
		const tokens = tokenize('let x');
		expect(tokens[0].kind).toBe(TokenKind.Let);
		expect(tokens[1]).toMatchObject({ kind: TokenKind.Identifier, value: 'x' });
	});

	it('tokenizes strict equality', () => {
		const tokens = tokenize('a === b');
		expect(tokens[1].kind).toBe(TokenKind.StrictEq);
	});

	it('tokenizes strict inequality', () => {
		const tokens = tokenize('a !== b');
		expect(tokens[1].kind).toBe(TokenKind.StrictNe);
	});

	it('records token spans', () => {
		const tokens = tokenize('let x');
		expect(tokens[0].span).toMatchObject({ line: 1, column: 1 });
	});

	it('throws on unterminated string', () => {
		expect(() => tokenize('"hello')).toThrow(ParseError);
	});
});
