import { BudgetExceededError } from '../errors/budget.js';
import { RuntimeError, TypeError as ScriptTypeError } from '../errors/runtime.js';
import type {
	Program,
	Statement,
	Expression,
	AssignTarget,
} from '../ast/nodes.js';
import type { SourceSpan } from '../errors/types.js';
import { Environment } from './environment.js';
import {
	DEFAULT_BUDGETS,
	checkArrayLength,
	checkObjectKeys,
	checkStringLength,
	checkValueDepth,
	type Budgets,
} from './limits.js';
import type { RuntimeValue, VMFunction } from './values.js';
import { isVMFunction } from './values.js';

export class ReturnThrow {
	constructor(public readonly value: RuntimeValue) {}
}

function truthy(v: RuntimeValue): boolean {
	if (v === false || v === null) return false;
	if (typeof v === 'number') return v !== 0;
	if (typeof v === 'string') return v.length > 0;
	return true;
}

function strictEqual(a: RuntimeValue, b: RuntimeValue): boolean {
	if (a === b) return true;
	if (typeof a !== typeof b) return false;
	if (a === null || b === null) return false;
	if (typeof a === 'number' && typeof b === 'number') return a === b;
	if (typeof a === 'string' && typeof b === 'string') return a === b;
	if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
	return false;
}

function ensureNumber(v: RuntimeValue, span?: SourceSpan): number {
	if (typeof v !== 'number') {
		throw new ScriptTypeError('Expected number', { span });
	}
	if (!Number.isFinite(v)) {
		throw new ScriptTypeError('Number must be finite', { span });
	}
	return v;
}

export interface RunState {
	instructions: number;
	callDepth: number;
	budgets: Budgets;
}

function createEvaluator(options?: { budgets?: Partial<Budgets>; state?: RunState }) {
	const budgets: Budgets = { ...DEFAULT_BUDGETS, ...options?.budgets };
	const state: RunState = options?.state ?? {
		instructions: 0,
		callDepth: 0,
		budgets,
	};
	state.budgets = budgets;

	function tick(span?: SourceSpan): void {
		state.instructions++;
		if (state.instructions > budgets.maxInstructions) {
			throw new BudgetExceededError(
				`Instruction budget exceeded (${budgets.maxInstructions})`,
				'maxInstructions',
				{ span }
			);
		}
	}

	function setLHS(target: AssignTarget, value: RuntimeValue, env: Environment, span?: SourceSpan): void {
		if (target.kind === 'Identifier') {
			if (!env.set(target.name, value)) {
				throw new RuntimeError(`Undefined variable: ${target.name}`, { span: target.span ?? span });
			}
			return;
		}
		if (target.kind === 'Member') {
			const obj = evaluateExpr(target.object, env);
			if (obj === null || typeof obj !== 'object') {
				throw new ScriptTypeError('Cannot assign property of non-object', { span: target.span ?? span });
			}
			const o = obj as Record<string, RuntimeValue>;
			o[target.property] = value;
			return;
		}
		if (target.kind === 'Index') {
			const obj = evaluateExpr(target.object, env);
			const idx = evaluateExpr(target.index, env);
			if (obj === null || typeof obj !== 'object') {
				throw new ScriptTypeError('Cannot assign index of non-object', { span: target.span ?? span });
			}
			const o = obj as Record<string, RuntimeValue>;
			const key = typeof idx === 'number' ? String(Math.floor(idx)) : String(idx);
			o[key] = value;
			return;
		}
	}

	function evaluateExpr(expr: Expression, env: Environment): RuntimeValue {
		tick(expr.span);

		switch (expr.kind) {
			case 'Literal':
				if (typeof expr.value === 'string') {
					checkStringLength(expr.value.length, budgets, expr.span);
				}
				return expr.value;
			case 'Identifier': {
				const v = env.get(expr.name);
				if (v === undefined) {
					throw new RuntimeError(`Undefined variable: ${expr.name}`, { span: expr.span });
				}
				return v;
			}
			case 'Binary': {
				const left = evaluateExpr(expr.left, env);
				const right = evaluateExpr(expr.right, env);
				if (expr.op === '&&') return truthy(left) ? right : left;
				if (expr.op === '||') return truthy(left) ? left : right;
				if (expr.op === '===') return strictEqual(left, right);
				if (expr.op === '!==') return !strictEqual(left, right);
				if (expr.op === '<' || expr.op === '<=' || expr.op === '>' || expr.op === '>=') {
					const a = ensureNumber(left, expr.span);
					const b = ensureNumber(right, expr.span);
					const r =
						expr.op === '<' ? a < b : expr.op === '<=' ? a <= b : expr.op === '>' ? a > b : a >= b;
					return r;
				}
				if (expr.op === '+') {
					if (typeof left === 'string' || typeof right === 'string') {
						const s = String(left) + String(right);
						checkStringLength(s.length, budgets, expr.span);
						return s;
					}
					const a = ensureNumber(left, expr.span);
					const b = ensureNumber(right, expr.span);
					const r = a + b;
					if (!Number.isFinite(r)) throw new ScriptTypeError('Result is not finite', { span: expr.span });
					return r;
				}
				if (expr.op === '-') {
					const a = ensureNumber(left, expr.span);
					const b = ensureNumber(right, expr.span);
					const r = a - b;
					if (!Number.isFinite(r)) throw new ScriptTypeError('Result is not finite', { span: expr.span });
					return r;
				}
				if (expr.op === '*') {
					const a = ensureNumber(left, expr.span);
					const b = ensureNumber(right, expr.span);
					const r = a * b;
					if (!Number.isFinite(r)) throw new ScriptTypeError('Result is not finite', { span: expr.span });
					return r;
				}
				if (expr.op === '/') {
					const a = ensureNumber(left, expr.span);
					const b = ensureNumber(right, expr.span);
					if (b === 0) throw new ScriptTypeError('Division by zero', { span: expr.span });
					const r = a / b;
					if (!Number.isFinite(r)) throw new ScriptTypeError('Result is not finite', { span: expr.span });
					return r;
				}
				if (expr.op === '%') {
					const a = ensureNumber(left, expr.span);
					const b = ensureNumber(right, expr.span);
					if (b === 0) throw new ScriptTypeError('Division by zero', { span: expr.span });
					const r = a % b;
					if (!Number.isFinite(r)) throw new ScriptTypeError('Result is not finite', { span: expr.span });
					return r;
				}
				return null;
			}
			case 'Unary': {
				const arg = evaluateExpr(expr.argument, env);
				if (expr.op === '!') return !truthy(arg);
				const n = ensureNumber(arg, expr.span);
				const r = -n;
				if (!Number.isFinite(r)) throw new ScriptTypeError('Result is not finite', { span: expr.span });
				return r;
			}
			case 'Call': {
				const callee = evaluateExpr(expr.callee, env);
				if (!isVMFunction(callee)) {
					throw new ScriptTypeError('Not a function', { span: expr.span });
				}
				if (state.callDepth >= budgets.maxCallDepth) {
					throw new BudgetExceededError(
						`Call depth exceeded (${budgets.maxCallDepth})`,
						'maxCallDepth',
						{ span: expr.span }
					);
				}
				const args: RuntimeValue[] = [];
				for (const a of expr.args) {
					args.push(evaluateExpr(a, env));
				}
				const childEnv = env.child();
				for (let i = 0; i < callee.params.length; i++) {
					childEnv.declare(callee.params[i]!, i < args.length ? args[i]! : null);
				}
				state.callDepth++;
				try {
					const result = runStatements(callee.body.statements, childEnv);
					return result ?? null;
				} catch (e) {
					if (e instanceof ReturnThrow) {
						return e.value;
					}
					throw e;
				} finally {
					state.callDepth--;
				}
			}
			case 'Member': {
				const obj = evaluateExpr(expr.object, env);
				if (obj === null || typeof obj !== 'object') {
					throw new ScriptTypeError('Cannot read property of non-object', { span: expr.span });
				}
				const o = obj as Record<string, RuntimeValue>;
				return o[expr.property] ?? null;
			}
			case 'Index': {
				const obj = evaluateExpr(expr.object, env);
				const idx = evaluateExpr(expr.index, env);
				if (obj === null || typeof obj !== 'object') {
					throw new ScriptTypeError('Cannot read index of non-object', { span: expr.span });
				}
				const o = obj as Record<string, RuntimeValue>;
				const key = typeof idx === 'number' ? String(Math.floor(idx)) : String(idx);
				return o[key] ?? null;
			}
			case 'ArrayLiteral': {
				const elements: RuntimeValue[] = [];
				for (const e of expr.elements) {
					elements.push(evaluateExpr(e, env));
				}
				checkArrayLength(elements.length, budgets, expr.span);
				checkValueDepth(elements as RuntimeValue, budgets, expr.span);
				return elements as RuntimeValue;
			}
			case 'ObjectLiteral': {
				const obj: Record<string, RuntimeValue> = {};
				for (const { key, value } of expr.entries) {
					obj[key] = evaluateExpr(value, env);
				}
				checkObjectKeys(Object.keys(obj).length, budgets, expr.span);
				checkValueDepth(obj as RuntimeValue, budgets, expr.span);
				return obj as RuntimeValue;
			}
			case 'Group':
				return evaluateExpr(expr.expression, env);
			case 'Assignment':
				const val = evaluateExpr(expr.value, env);
				setLHS(expr.target, val, env, expr.span);
				return val;
		}
	}

	function runStatements(statements: Statement[], env: Environment): RuntimeValue | undefined {
		for (const stmt of statements) {
			tick(stmt.span);
			switch (stmt.kind) {
				case 'Let': {
					const value = evaluateExpr(stmt.value, env);
					env.declare(stmt.name, value);
					break;
				}
				case 'Assignment':
					setLHS(stmt.target, evaluateExpr(stmt.value, env), env, stmt.span);
					break;
				case 'ExpressionStatement':
					evaluateExpr(stmt.expression, env);
					break;
				case 'Return':
					throw new ReturnThrow(evaluateExpr(stmt.value, env));
				case 'If': {
					const test = evaluateExpr(stmt.test, env);
					if (truthy(test)) {
						return runStatements(stmt.consequent.statements, env);
					}
					let alt = stmt.alternate;
					while (alt) {
						if (alt.kind === 'ElseIf') {
							if (truthy(evaluateExpr(alt.test, env))) {
								return runStatements(alt.consequent.statements, env);
							}
							alt = alt.alternate;
						} else {
							return runStatements(alt.statements, env);
						}
					}
					break;
				}
				case 'For': {
					const loopEnv = env.child();
					runStatements([stmt.init], loopEnv);
					for (;;) {
						const testVal = evaluateExpr(stmt.test, loopEnv);
						if (!truthy(testVal)) break;
						const result = runStatements(stmt.body.statements, loopEnv);
						if (result !== undefined && result !== null) {
							// ReturnThrow would have been thrown
						}
						setLHS(stmt.update.target, evaluateExpr(stmt.update.value, loopEnv), loopEnv, stmt.span);
					}
					break;
				}
				case 'FunctionDeclaration': {
					const fn: VMFunction = {
						type: 'function',
						params: stmt.params,
						body: stmt.body,
						env,
					};
					env.declare(stmt.name, fn);
					break;
				}
				case 'Block':
					runStatements(stmt.statements, env.child());
					break;
			}
		}
		return undefined;
	}

	return { runStatements, evaluateExpr };
}

export function run(
	ast: Program,
	env: Environment,
	options?: { budgets?: Partial<Budgets>; state?: RunState }
): RuntimeValue {
	const { runStatements } = createEvaluator(options);
	runStatements(ast.body, env);
	return null;
}

export function evaluateExpression(
	expr: Expression,
	env: Environment,
	options?: { budgets?: Partial<Budgets>; state?: RunState }
): RuntimeValue {
	const { evaluateExpr } = createEvaluator(options);
	return evaluateExpr(expr, env);
}
