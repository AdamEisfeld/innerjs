import type { SourceSpan } from './types.js';
import { ScriptError } from './types.js';

/**
	* Thrown when the lexer or parser encounters invalid syntax.
	*/
export class ParseError extends ScriptError {
	constructor(message: string, options?: { span?: SourceSpan; code?: string }) {
		super(message, options);
	}
}
