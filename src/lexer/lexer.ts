import { ParseError } from '../errors/parse.js';
import type { SourceSpan } from '../errors/types.js';
import { KEYWORDS, Token, TokenKind } from './tokens.js';

function span(startLine: number, startCol: number, endLine: number, endCol: number): SourceSpan {
	return { line: startLine, column: startCol, endLine, endColumn: endCol };
}

export function tokenize(source: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	let line = 1;
	let column = 1;

	function advance(): string | undefined {
		if (i >= source.length) return undefined;
		const c = source[i];
		i++;
		if (c === '\n') {
			line++;
			column = 1;
		} else {
			column++;
		}
		return c;
	}

	function peek(): string | undefined {
		return source[i];
	}

	function peekNext(): string | undefined {
		return source[i + 1];
	}

	function currentPosition(): { line: number; column: number } {
		return { line, column };
	}

	function skipWhitespace(): void {
		while (i < source.length) {
			const c = source[i];
			if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
				advance();
			} else {
				break;
			}
		}
	}

	function readNumber(): Token {
		const start = currentPosition();
		let num = '';
		while (i < source.length && /[0-9]/.test(source[i])) {
			num += advance();
		}
		if (peek() === '.' && /[0-9]/.test(peekNext() ?? '')) {
			num += advance();
			while (i < source.length && /[0-9]/.test(source[i])) {
				num += advance();
			}
		}
		const end = currentPosition();
		const value = parseFloat(num);
		tokens.push({
			kind: TokenKind.Number,
			value,
			span: span(start.line, start.column, end.line, end.column),
		});
		return tokens[tokens.length - 1];
	}

	function readString(): Token {
		const start = currentPosition();
		advance(); // "
		let value = '';
		let closed = false;
		while (i < source.length) {
			const c = peek();
			if (c === undefined) {
				throw new ParseError('Unterminated string', {
					span: { line: start.line, column: start.column },
				});
			}
			if (c === '"') {
				advance();
				closed = true;
				break;
			}
			if (c === '\\') {
				advance();
				const esc = advance();
				if (esc === 'n') value += '\n';
				else if (esc === 'r') value += '\r';
				else if (esc === 't') value += '\t';
				else if (esc === '"') value += '"';
				else if (esc === '\\') value += '\\';
				else {
					throw new ParseError(`Invalid escape sequence \\${esc ?? ''}`, {
						span: { line, column },
					});
				}
				continue;
			}
			value += advance();
		}
		if (!closed) {
			throw new ParseError('Unterminated string', {
				span: { line: start.line, column: start.column },
			});
		}
		const end = currentPosition();
		tokens.push({
			kind: TokenKind.String,
			value,
			span: span(start.line, start.column, end.line, end.column),
		});
		return tokens[tokens.length - 1];
	}

	function readIdentifierOrKeyword(): Token {
		const start = currentPosition();
		let id = '';
		const first = peek();
		if (first && /[a-zA-Z_$]/.test(first)) {
			id += advance();
		}
		while (i < source.length) {
			const c = peek();
			if (c && /[a-zA-Z0-9_$]/.test(c)) {
				id += advance();
			} else {
				break;
			}
		}
		const end = currentPosition();
		const kind = KEYWORDS[id] ?? TokenKind.Identifier;
		const value = kind === TokenKind.Identifier ? id : undefined;
		tokens.push({
			kind,
			value,
			span: span(start.line, start.column, end.line, end.column),
		});
		return tokens[tokens.length - 1];
	}

	while (i < source.length) {
		skipWhitespace();
		if (i >= source.length) break;

		const start = currentPosition();
		const c = peek();

		if (/[0-9]/.test(c!)) {
			readNumber();
			continue;
		}

		if (c === '"') {
			readString();
			continue;
		}

		if (/[a-zA-Z_$]/.test(c!)) {
			readIdentifierOrKeyword();
			continue;
		}

		// Multi-char operators
		if (c === '=' && peekNext() === '=' && source[i + 2] === '=') {
			advance(); advance(); advance();
			tokens.push({ kind: TokenKind.StrictEq, span: span(start.line, start.column, line, column) });
			continue;
		}
		if (c === '!' && peekNext() === '=' && source[i + 2] === '=') {
			advance(); advance(); advance();
			tokens.push({ kind: TokenKind.StrictNe, span: span(start.line, start.column, line, column) });
			continue;
		}
		if (c === '<' && peekNext() === '=') {
			advance(); advance();
			tokens.push({ kind: TokenKind.Le, span: span(start.line, start.column, line, column) });
			continue;
		}
		if (c === '>' && peekNext() === '=') {
			advance(); advance();
			tokens.push({ kind: TokenKind.Ge, span: span(start.line, start.column, line, column) });
			continue;
		}
		if (c === '&' && peekNext() === '&') {
			advance(); advance();
			tokens.push({ kind: TokenKind.And, span: span(start.line, start.column, line, column) });
			continue;
		}
		if (c === '|' && peekNext() === '|') {
			advance(); advance();
			tokens.push({ kind: TokenKind.Or, span: span(start.line, start.column, line, column) });
			continue;
		}

		// Single-char
		const single: Record<string, TokenKind> = {
			'+': TokenKind.Plus,
			'-': TokenKind.Minus,
			'*': TokenKind.Star,
			'/': TokenKind.Slash,
			'%': TokenKind.Percent,
			'<': TokenKind.Lt,
			'>': TokenKind.Gt,
			'!': TokenKind.Not,
			'=': TokenKind.Eq,
			'(': TokenKind.LParen,
			')': TokenKind.RParen,
			'{': TokenKind.LBrace,
			'}': TokenKind.RBrace,
			'[': TokenKind.LBracket,
			']': TokenKind.RBracket,
			',': TokenKind.Comma,
			'.': TokenKind.Dot,
			';': TokenKind.Semicolon,
			':': TokenKind.Colon,
		};
		if (single[c!] !== undefined) {
			advance();
			const end = currentPosition();
			tokens.push({ kind: single[c!], span: span(start.line, start.column, end.line, end.column) });
			continue;
		}

		throw new ParseError(`Unexpected character: ${JSON.stringify(c)}`, {
			span: { line: start.line, column: start.column },
		});
	}

	tokens.push({
		kind: TokenKind.EOF,
		span: span(line, column, line, column),
	});
	return tokens;
}
