import type { SourceSpan } from '../errors/types.js';

export interface SourceSpanNode {
	span?: SourceSpan;
}

export type BinaryOp =
	| '+'
	| '-'
	| '*'
	| '/'
	| '%'
	| '==='
	| '!=='
	| '<'
	| '<='
	| '>'
	| '>=';

export type Program = { kind: 'Program'; body: Statement[] } & SourceSpanNode;

export type Statement =
	| LetStatement
	| AssignmentStatement
	| ExpressionStatement
	| ReturnStatement
	| IfStatement
	| ForStatement
	| FunctionDeclaration
	| BlockStatement;

export interface LetStatement extends SourceSpanNode {
	kind: 'Let';
	name: string;
	value: Expression;
}

export interface AssignmentStatement extends SourceSpanNode {
	kind: 'Assignment';
	target: AssignTarget;
	value: Expression;
}

/** LHS of assignment: Identifier | Member | Index */
export type AssignTarget = IdentifierExpr | MemberExpr | IndexExpr;

export interface ExpressionStatement extends SourceSpanNode {
	kind: 'ExpressionStatement';
	expression: Expression;
}

export interface ReturnStatement extends SourceSpanNode {
	kind: 'Return';
	value: Expression;
}

export interface IfStatement extends SourceSpanNode {
	kind: 'If';
	test: Expression;
	consequent: BlockStatement;
	alternate?: ElseIfBranch | BlockStatement;
}

export interface ElseIfBranch extends SourceSpanNode {
	kind: 'ElseIf';
	test: Expression;
	consequent: BlockStatement;
	alternate?: ElseIfBranch | BlockStatement;
}

export interface ForStatement extends SourceSpanNode {
	kind: 'For';
	init: LetStatement;
	test: Expression;
	update: AssignmentStatement;
	body: BlockStatement;
}

export interface FunctionDeclaration extends SourceSpanNode {
	kind: 'FunctionDeclaration';
	name: string;
	params: string[];
	body: BlockStatement;
}

export interface BlockStatement extends SourceSpanNode {
	kind: 'Block';
	statements: Statement[];
}

export type Expression =
	| LiteralExpr
	| IdentifierExpr
	| BinaryExpr
	| UnaryExpr
	| CallExpr
	| MemberExpr
	| IndexExpr
	| ArrayLiteralExpr
	| ObjectLiteralExpr
	| GroupExpr
	| AssignmentExpr;

/** Parsed as expression; statement parser converts to AssignmentStatement when at statement level */
export interface AssignmentExpr extends SourceSpanNode {
	kind: 'Assignment';
	target: AssignTarget;
	value: Expression;
}

export interface LiteralExpr extends SourceSpanNode {
	kind: 'Literal';
	value: null | boolean | number | string;
}

export interface IdentifierExpr extends SourceSpanNode {
	kind: 'Identifier';
	name: string;
}

export interface BinaryExpr extends SourceSpanNode {
	kind: 'Binary';
	op: BinaryOp | '&&' | '||';
	left: Expression;
	right: Expression;
}

export interface UnaryExpr extends SourceSpanNode {
	kind: 'Unary';
	op: '!' | '-';
	argument: Expression;
}

export interface CallExpr extends SourceSpanNode {
	kind: 'Call';
	callee: Expression;
	args: Expression[];
}

export interface MemberExpr extends SourceSpanNode {
	kind: 'Member';
	object: Expression;
	property: string;
}

export interface IndexExpr extends SourceSpanNode {
	kind: 'Index';
	object: Expression;
	index: Expression;
}

export interface ArrayLiteralExpr extends SourceSpanNode {
	kind: 'ArrayLiteral';
	elements: Expression[];
}

export interface ObjectLiteralExpr extends SourceSpanNode {
	kind: 'ObjectLiteral';
	entries: { key: string; value: Expression }[];
}

export interface GroupExpr extends SourceSpanNode {
	kind: 'Group';
	expression: Expression;
}
