import { ParseError } from '../errors/parse.js';
import type { Token } from '../lexer/tokens.js';
import { TokenKind } from '../lexer/tokens.js';

export class TokenStream {
	private index = 0;

	constructor(private readonly tokens: Token[]) {}

	current(): Token {
		return this.tokens[this.index] ?? this.tokens[this.tokens.length - 1]!;
	}

	peek(): Token {
		return this.tokens[this.index]!;
	}

	advance(): Token {
		const t = this.tokens[this.index];
		if (t && t.kind !== TokenKind.EOF) {
			this.index++;
			return t;
		}
		return this.tokens[this.index]!;
	}

	atEOF(): boolean {
		return this.index >= this.tokens.length || this.tokens[this.index]?.kind === TokenKind.EOF;
	}

	expect(kind: TokenKind): Token {
		const t = this.current();
		if (t.kind !== kind) {
			throw new ParseError(`Expected ${kind}, got ${t.kind}`, { span: t.span });
		}
		this.advance();
		return t;
	}

	consume(kind: TokenKind): boolean {
		if (this.current().kind === kind) {
			this.advance();
			return true;
		}
		return false;
	}
}
