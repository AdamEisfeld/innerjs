import { ParseError } from '../errors/parse.js';
import type {
	AssignTarget,
	Expression,
	MemberExpr,
	IndexExpr,
} from '../ast/nodes.js';
import type { SourceSpan } from '../errors/types.js';
import { TokenKind } from '../lexer/tokens.js';
import type { TokenStream } from './stream.js';

function withSpan<T>(node: T, s: SourceSpan): T {
	(node as unknown as { span?: SourceSpan }).span = s;
	return node;
}

function isAssignTarget(node: Expression): node is AssignTarget {
	return node.kind === 'Identifier' || node.kind === 'Member' || node.kind === 'Index';
}

const PREC_ASSIGN = 0;
const PREC_OR = 1;
const PREC_AND = 2;
const PREC_EQ = 3;
const PREC_CMP = 4;
const PREC_ADD = 5;
const PREC_MUL = 6;
const PREC_UNARY = 7;
const PREC_CALL = 8;

export function parseExpression(stream: TokenStream, minPrec: number): Expression {
	let left: Expression;

	if (minPrec === PREC_CALL) {
		left = parsePrimary(stream);
		for (;;) {
			const tok = stream.current();
			if (stream.atEOF()) break;
			if (tok.kind === TokenKind.LParen) {
				stream.advance();
				const args: Expression[] = [];
				while (!stream.consume(TokenKind.RParen)) {
					if (args.length > 0) stream.expect(TokenKind.Comma);
					args.push(parseExpression(stream, PREC_ASSIGN));
				}
				left = withSpan({ kind: 'Call' as const, callee: left, args }, tok.span);
				continue;
			}
			if (tok.kind === TokenKind.Dot) {
				stream.advance();
				const id = stream.expect(TokenKind.Identifier);
				left = withSpan(
					{ kind: 'Member' as const, object: left, property: (id.value as string) ?? '' },
					tok.span
				) as MemberExpr;
				continue;
			}
			if (tok.kind === TokenKind.LBracket) {
				stream.advance();
				const index = parseExpression(stream, PREC_ASSIGN);
				stream.expect(TokenKind.RBracket);
				left = withSpan({ kind: 'Index' as const, object: left, index }, tok.span) as IndexExpr;
				continue;
			}
			break;
		}
	} else {
		if (minPrec <= PREC_UNARY) {
			const t = stream.current();
			if (t.kind === TokenKind.Not || t.kind === TokenKind.Minus) {
				stream.advance();
				const arg = parseExpression(stream, PREC_UNARY);
				left = withSpan(
					{ kind: 'Unary', op: t.kind === TokenKind.Not ? '!' : '-', argument: arg },
					t.span
				);
			} else {
				left = parseExpression(stream, PREC_CALL);
			}
		} else {
			left = parseExpression(stream, PREC_CALL);
		}

		for (;;) {
			const tok = stream.current();
			if (stream.atEOF()) break;

			if (minPrec <= PREC_ASSIGN && tok.kind === TokenKind.Eq && isAssignTarget(left)) {
				stream.advance();
				const value = parseExpression(stream, PREC_ASSIGN);
				const start = (left as { span?: SourceSpan }).span ?? tok.span;
				left = withSpan(
					{ kind: 'Assignment' as const, target: left as AssignTarget, value },
					start
				);
				continue;
			}
			if (minPrec <= PREC_OR && tok.kind === TokenKind.Or) {
				stream.advance();
				left = withSpan(
					{ kind: 'Binary' as const, op: '||' as const, left, right: parseExpression(stream, PREC_OR + 1) },
					tok.span
				);
				continue;
			}
			if (minPrec <= PREC_AND && tok.kind === TokenKind.And) {
				stream.advance();
				left = withSpan(
					{ kind: 'Binary' as const, op: '&&' as const, left, right: parseExpression(stream, PREC_AND + 1) },
					tok.span
				);
				continue;
			}
			if (minPrec <= PREC_EQ && (tok.kind === TokenKind.StrictEq || tok.kind === TokenKind.StrictNe)) {
				const op = tok.kind === TokenKind.StrictEq ? '===' : '!==';
				stream.advance();
				left = withSpan(
					{ kind: 'Binary' as const, op, left, right: parseExpression(stream, PREC_EQ + 1) },
					tok.span
				);
				continue;
			}
			if (
				minPrec <= PREC_CMP &&
				(tok.kind === TokenKind.Lt || tok.kind === TokenKind.Le || tok.kind === TokenKind.Gt || tok.kind === TokenKind.Ge)
			) {
				const op =
					tok.kind === TokenKind.Lt ? '<' : tok.kind === TokenKind.Le ? '<=' : tok.kind === TokenKind.Gt ? '>' : '>=';
				stream.advance();
				left = withSpan(
					{ kind: 'Binary' as const, op, left, right: parseExpression(stream, PREC_CMP + 1) },
					tok.span
				);
				continue;
			}
			if (minPrec <= PREC_ADD && (tok.kind === TokenKind.Plus || tok.kind === TokenKind.Minus)) {
				const op = tok.kind === TokenKind.Plus ? '+' : '-';
				stream.advance();
				left = withSpan(
					{ kind: 'Binary' as const, op, left, right: parseExpression(stream, PREC_ADD + 1) },
					tok.span
				);
				continue;
			}
			if (
				minPrec <= PREC_MUL &&
				(tok.kind === TokenKind.Star || tok.kind === TokenKind.Slash || tok.kind === TokenKind.Percent)
			) {
				const op = tok.kind === TokenKind.Star ? '*' : tok.kind === TokenKind.Slash ? '/' : '%';
				stream.advance();
				left = withSpan(
					{ kind: 'Binary' as const, op, left, right: parseExpression(stream, PREC_MUL + 1) },
					tok.span
				);
				continue;
			}
			break;
		}
	}
	return left;
}

function parsePrimary(stream: TokenStream): Expression {
	const t = stream.current();
	const start = t.span;

	switch (t.kind) {
		case TokenKind.Number:
			stream.advance();
			return withSpan({ kind: 'Literal' as const, value: t.value as number }, start);
		case TokenKind.String:
			stream.advance();
			return withSpan({ kind: 'Literal' as const, value: t.value as string }, start);
		case TokenKind.True:
			stream.advance();
			return withSpan({ kind: 'Literal' as const, value: true }, start);
		case TokenKind.False:
			stream.advance();
			return withSpan({ kind: 'Literal' as const, value: false }, start);
		case TokenKind.Null:
			stream.advance();
			return withSpan({ kind: 'Literal' as const, value: null }, start);
		case TokenKind.Identifier:
			stream.advance();
			return withSpan({ kind: 'Identifier' as const, name: (t.value as string) ?? '' }, start);
		case TokenKind.LParen: {
			stream.advance();
			const inner = parseExpression(stream, PREC_ASSIGN);
			stream.expect(TokenKind.RParen);
			return withSpan({ kind: 'Group' as const, expression: inner }, start);
		}
		case TokenKind.LBracket: {
			stream.advance();
			const elements: Expression[] = [];
			while (!stream.consume(TokenKind.RBracket)) {
				if (elements.length > 0) stream.expect(TokenKind.Comma);
				elements.push(parseExpression(stream, PREC_ASSIGN));
			}
			return withSpan({ kind: 'ArrayLiteral' as const, elements }, start);
		}
		case TokenKind.LBrace: {
			stream.advance();
			const entries: { key: string; value: Expression }[] = [];
			while (!stream.consume(TokenKind.RBrace)) {
				if (entries.length > 0) stream.expect(TokenKind.Comma);
				const keyTok = stream.current();
				if (keyTok.kind === TokenKind.Identifier) {
					const key = (keyTok.value as string) ?? '';
					stream.advance();
					stream.expect(TokenKind.Colon);
					const value = parseExpression(stream, PREC_ASSIGN);
					entries.push({ key, value });
				} else {
					throw new ParseError('Expected identifier in object literal', { span: keyTok.span });
				}
			}
			return withSpan({ kind: 'ObjectLiteral' as const, entries }, start);
		}
		default:
			throw new ParseError(`Unexpected token in expression: ${t.kind}`, { span: t.span });
	}
}
