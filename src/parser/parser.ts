import { ParseError } from '../errors/parse.js';
import type {
	Program,
	Statement,
	BlockStatement,
	LetStatement,
	AssignmentStatement,
	ExpressionStatement,
	ReturnStatement,
	IfStatement,
	ElseIfBranch,
	ForStatement,
	FunctionDeclaration,
	Expression,
} from '../ast/nodes.js';
import type { SourceSpan } from '../errors/types.js';
import { TokenKind } from '../lexer/tokens.js';
import { parseExpression } from './pratt.js';
import { TokenStream } from './stream.js';

function withSpan<T extends { span?: SourceSpan }>(node: T, s: SourceSpan): T {
	(node as { span?: SourceSpan }).span = s;
	return node;
}

export function parse(tokens: import('../lexer/tokens.js').Token[]): Program {
	const stream = new TokenStream(tokens);
	const body: Statement[] = [];
	while (!stream.atEOF() && stream.current().kind !== TokenKind.EOF) {
		body.push(parseStatement(stream));
	}
	return { kind: 'Program', body };
}

function parseStatement(stream: TokenStream): Statement {
	const start = stream.current().span;

	if (stream.consume(TokenKind.Let)) {
		const id = stream.expect(TokenKind.Identifier);
		stream.expect(TokenKind.Eq);
		const value = parseExpression(stream, 0);
		stream.expect(TokenKind.Semicolon);
		return withSpan<LetStatement>(
			{ kind: 'Let', name: (id.value as string) ?? '', value },
			start
		);
	}

	if (stream.consume(TokenKind.Return)) {
		const value = parseExpression(stream, 0);
		stream.expect(TokenKind.Semicolon);
		return withSpan<ReturnStatement>({ kind: 'Return', value }, start);
	}

	if (stream.consume(TokenKind.If)) {
		stream.expect(TokenKind.LParen);
		const test = parseExpression(stream, 0);
		stream.expect(TokenKind.RParen);
		const consequent = parseBlock(stream);
		const elseIfParts: { test: Expression; consequent: BlockStatement }[] = [];
		let finalElse: BlockStatement | undefined;
		while (stream.consume(TokenKind.Else)) {
			if (stream.consume(TokenKind.If)) {
				stream.expect(TokenKind.LParen);
				const elseIfTest = parseExpression(stream, 0);
				stream.expect(TokenKind.RParen);
				elseIfParts.push({ test: elseIfTest, consequent: parseBlock(stream) });
			} else {
				finalElse = parseBlock(stream);
				break;
			}
		}
		let alternate: IfStatement['alternate'] | undefined = finalElse;
		for (let i = elseIfParts.length - 1; i >= 0; i--) {
			const p = elseIfParts[i]!;
			alternate = withSpan<ElseIfBranch>(
				{ kind: 'ElseIf', test: p.test, consequent: p.consequent, alternate },
				p.consequent.span ?? start
			);
		}
		return withSpan<IfStatement>({ kind: 'If', test, consequent, alternate }, start);
	}

	if (stream.consume(TokenKind.For)) {
		stream.expect(TokenKind.LParen);
		stream.expect(TokenKind.Let);
		const initId = stream.expect(TokenKind.Identifier);
		stream.expect(TokenKind.Eq);
		const initValue = parseExpression(stream, 0);
		stream.expect(TokenKind.Semicolon);
		const init = withSpan<LetStatement>(
			{ kind: 'Let', name: (initId.value as string) ?? '', value: initValue },
			initId.span
		);
		const test = parseExpression(stream, 0);
		stream.expect(TokenKind.Semicolon);
		const updateExpr = parseExpression(stream, 0);
		if (updateExpr.kind !== 'Assignment') {
			throw new ParseError('For loop update must be an assignment', { span: stream.current().span });
		}
		const update = withSpan<AssignmentStatement>(
			{ kind: 'Assignment', target: updateExpr.target, value: updateExpr.value },
			updateExpr.span ?? stream.current().span
		);
		stream.expect(TokenKind.RParen);
		const body = parseBlock(stream);
		return withSpan<ForStatement>({ kind: 'For', init, test, update, body }, start);
	}

	if (stream.consume(TokenKind.Function)) {
		const id = stream.expect(TokenKind.Identifier);
		stream.expect(TokenKind.LParen);
		const params: string[] = [];
		while (!stream.consume(TokenKind.RParen)) {
			if (params.length > 0) stream.expect(TokenKind.Comma);
			const p = stream.expect(TokenKind.Identifier);
			params.push((p.value as string) ?? '');
		}
		const body = parseBlock(stream);
		return withSpan<FunctionDeclaration>(
			{ kind: 'FunctionDeclaration', name: (id.value as string) ?? '', params, body },
			start
		);
	}

	if (stream.current().kind === TokenKind.LBrace) {
		return parseBlock(stream);
	}

	const expr = parseExpression(stream, 0);
	stream.expect(TokenKind.Semicolon);
	if (expr.kind === 'Assignment') {
		return withSpan<AssignmentStatement>(
			{ kind: 'Assignment', target: expr.target, value: expr.value },
			expr.span ?? start
		);
	}
	return withSpan<ExpressionStatement>({ kind: 'ExpressionStatement', expression: expr }, start);
}

function parseBlock(stream: TokenStream): BlockStatement {
	const start = stream.current().span;
	stream.expect(TokenKind.LBrace);
	const statements: Statement[] = [];
	while (!stream.consume(TokenKind.RBrace)) {
		statements.push(parseStatement(stream));
	}
	return withSpan<BlockStatement>({ kind: 'Block', statements }, start);
}
