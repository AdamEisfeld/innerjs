import type { Program, Statement, Expression } from '../ast/nodes.js';
import { ValidationError } from '../errors/validation.js';
import type { SourceSpan } from '../errors/types.js';

export interface CheckOptions {
	maxASTNodes?: number;
}

function visitSpan(node: { span?: SourceSpan }): SourceSpan | undefined {
	return node.span;
}

function isFiniteNumber(n: number): boolean {
	return typeof n === 'number' && Number.isFinite(n);
}

export function check(ast: Program, options?: CheckOptions): void {
	let nodeCount = 0;
	const maxNodes = options?.maxASTNodes;

	function countNode(span?: SourceSpan): void {
		nodeCount++;
		if (maxNodes != null && nodeCount > maxNodes) {
			throw new ValidationError('Program exceeds maximum AST node count', { span });
		}
	}

	function checkExpression(expr: Expression): void {
		countNode(expr.span);
		switch (expr.kind) {
			case 'Literal':
				if (typeof expr.value === 'number' && !isFiniteNumber(expr.value)) {
					throw new ValidationError('Number literal must be finite (no NaN or Infinity)', { span: expr.span });
				}
				break;
			case 'Identifier':
				break;
			case 'Binary':
				checkExpression(expr.left);
				checkExpression(expr.right);
				break;
			case 'Unary':
				checkExpression(expr.argument);
				break;
			case 'Call':
				checkExpression(expr.callee);
				for (const a of expr.args) checkExpression(a);
				break;
			case 'Member':
				checkExpression(expr.object);
				break;
			case 'Index':
				checkExpression(expr.object);
				checkExpression(expr.index);
				break;
			case 'ArrayLiteral':
				for (const e of expr.elements) checkExpression(e);
				break;
			case 'ObjectLiteral':
				for (const { value } of expr.entries) checkExpression(value);
				break;
			case 'Group':
				checkExpression(expr.expression);
				break;
			case 'Assignment':
				checkExpression(expr.value);
				break;
		}
	}

	function checkStatement(stmt: Statement): void {
		countNode(visitSpan(stmt));
		switch (stmt.kind) {
			case 'Let':
				checkExpression(stmt.value);
				break;
			case 'Assignment':
				checkExpression(stmt.value);
				break;
			case 'ExpressionStatement':
				checkExpression(stmt.expression);
				break;
			case 'Return':
				checkExpression(stmt.value);
				break;
			case 'If': {
				checkExpression(stmt.test);
				checkStatement(stmt.consequent);
				let alt = stmt.alternate;
				while (alt) {
					if (alt.kind === 'ElseIf') {
						checkExpression(alt.test);
						checkStatement(alt.consequent);
						alt = alt.alternate;
					} else {
						checkStatement(alt);
						break;
					}
				}
				break;
			}
			case 'For':
				checkStatement(stmt.init);
				checkExpression(stmt.test);
				checkStatement(stmt.update);
				checkStatement(stmt.body);
				break;
			case 'FunctionDeclaration':
				checkStatement(stmt.body);
				break;
			case 'Block':
				for (const s of stmt.statements) checkStatement(s);
				break;
		}
	}

	countNode(ast.span);
	for (const stmt of ast.body) {
		checkStatement(stmt);
	}
}
