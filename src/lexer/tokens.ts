import type { SourceSpan } from '../errors/types.js';

export enum TokenKind {
	// Keywords
	Let = 'Let',
	If = 'If',
	Else = 'Else',
	For = 'For',
	Function = 'Function',
	Return = 'Return',
	True = 'True',
	False = 'False',
	Null = 'Null',
	// Literals
	Number = 'Number',
	String = 'String',
	Identifier = 'Identifier',
	// Operators (multi-char first for lexer)
	Eq = '=',           // assignment
	StrictEq = '===',
	StrictNe = '!==',
	Lt = '<',
	Le = '<=',
	Gt = '>',
	Ge = '>=',
	And = '&&',
	Or = '||',
	Not = '!',
	Plus = '+',
	Minus = '-',
	Star = '*',
	Slash = '/',
	Percent = '%',
	// Punctuation
	LParen = '(',
	RParen = ')',
	LBrace = '{',
	RBrace = '}',
	LBracket = '[',
	RBracket = ']',
	Comma = ',',
	Dot = '.',
	Semicolon = ';',
	Colon = ':',
	// Special
	EOF = 'EOF',
}

export interface Token {
	kind: TokenKind;
	value?: string | number; // for Identifier, String, Number
	span: SourceSpan;
}

export const KEYWORDS: Record<string, TokenKind> = {
	let: TokenKind.Let,
	if: TokenKind.If,
	else: TokenKind.Else,
	for: TokenKind.For,
	function: TokenKind.Function,
	return: TokenKind.Return,
	true: TokenKind.True,
	false: TokenKind.False,
	null: TokenKind.Null,
};
