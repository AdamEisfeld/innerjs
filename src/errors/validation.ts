import type { SourceSpan } from './types.js';
import { ScriptError } from './types.js';

/**
	* Thrown when static validation fails (bad literal, disallowed construct).
	*/
export class ValidationError extends ScriptError {
	constructor(message: string, options?: { span?: SourceSpan; code?: string }) {
		super(message, options);
	}
}
