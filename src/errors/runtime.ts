import type { SourceSpan } from './types.js';
import { ScriptError } from './types.js';

/**
	* Generic runtime failure (e.g. undefined variable).
	*/
export class RuntimeError extends ScriptError {
	constructor(message: string, options?: { span?: SourceSpan; code?: string }) {
		super(message, options);
	}
}

/**
	* Runtime type issues: not a function, cannot read property of number, etc.
	*/
export class TypeError extends ScriptError {
	constructor(message: string, options?: { span?: SourceSpan; code?: string }) {
		super(message, options);
	}
}
