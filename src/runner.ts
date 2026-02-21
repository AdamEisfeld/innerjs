import type { Program } from './ast/nodes.js';
import { check } from './checker/checker.js';
import type { VMValue } from './vm/values.js';
import { isVMFunction } from './vm/values.js';
import { RuntimeError } from './errors/runtime.js';
import { tokenize } from './lexer/lexer.js';
import { TokenKind } from './lexer/tokens.js';
import { parse } from './parser/parser.js';
import { parseExpression } from './parser/pratt.js';
import { TokenStream } from './parser/stream.js';
import { Environment } from './vm/environment.js';
import { run, evaluateExpression, ReturnThrow } from './vm/interpreter.js';
import type { Budgets } from './vm/limits.js';
import { DEFAULT_BUDGETS } from './vm/limits.js';

export type { VMValue };

export interface RunnerOptions {
	budgets?: Partial<Budgets>;
}

export class Runner {
	private ast: Program | null = null;
	private globalEnv: Environment | null = null;
	private readonly budgets: Budgets;

	constructor(options?: RunnerOptions) {
		this.budgets = { ...DEFAULT_BUDGETS, ...options?.budgets };
	}

	/**
		* Parse, validate, and load program. Idempotent: each load replaces prior program state.
		*/
	load(source: string): void {
		const tokens = tokenize(source);
		const ast = parse(tokens);
		check(ast);
		this.ast = ast;
		this.globalEnv = new Environment();
		if (this.ast) {
			run(this.ast, this.globalEnv, { budgets: this.budgets });
		}
	}

	/**
		* Call a named function defined in the program. Args must be valid VMValues.
		*/
	call(functionName: string, args: VMValue[] = []): VMValue {
		if (!this.ast || !this.globalEnv) {
			throw new RuntimeError('No program loaded; call load() first');
		}
		const fn = this.globalEnv.get(functionName);
		if (fn === undefined) {
			throw new RuntimeError(`Function not found: ${functionName}`);
		}
		if (!isVMFunction(fn)) {
			throw new RuntimeError(`Not a function: ${functionName}`);
		}
		const childEnv = this.globalEnv.child();
		for (let i = 0; i < fn.params.length; i++) {
			childEnv.declare(fn.params[i]!, i < args.length ? args[i]! : null);
		}
		try {
			const result = run(
				{ kind: 'Program', body: fn.body.statements },
				childEnv,
				{ budgets: this.budgets }
			);
			if (isVMFunction(result)) {
				throw new RuntimeError('Cannot return function to host');
			}
			return result as VMValue;
		} catch (e) {
			if (e instanceof ReturnThrow) {
				const val = e.value;
				if (isVMFunction(val)) {
					throw new RuntimeError('Cannot return function to host');
				}
				return val as VMValue;
			}
			throw e;
		}
	}

	/**
		* Evaluate a pure expression string (no statements). Returns VMValue.
		*/
	evalExpr(exprSource: string): VMValue {
		if (!this.globalEnv) {
			throw new RuntimeError('No program loaded; call load() first');
		}
		const tokens = tokenize(exprSource);
		const stream = new TokenStream(tokens);
		const expr = parseExpression(stream, 0);
		if (!stream.atEOF() && stream.current().kind !== TokenKind.EOF) {
			const t = stream.current();
			throw new RuntimeError(`Unexpected token in expression: ${t.kind}`, { span: t.span });
		}
		const result = evaluateExpression(expr, this.globalEnv, { budgets: this.budgets });
		if (isVMFunction(result)) {
			throw new RuntimeError('Cannot return function to host');
		}
		return result as VMValue;
	}

	/**
		* Return list of top-level function names declared in the program.
		*/
	listFunctions(): string[] {
		if (!this.globalEnv) return [];
		const names: string[] = [];
		// Environment doesn't expose keys; we need to get them from the AST or store on load.
		if (!this.ast) return [];
		for (const stmt of this.ast.body) {
			if (stmt.kind === 'FunctionDeclaration') {
				names.push(stmt.name);
			}
		}
		return names;
	}
}
