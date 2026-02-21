import type { SourceSpan } from './types.js';
import { ScriptError } from './types.js';

export type BudgetKind =
	| 'maxInstructions'
	| 'maxCallDepth'
	| 'maxArrayLength'
	| 'maxObjectKeys'
	| 'maxValueDepth'
	| 'maxStringLength';

/**
	* Thrown when a runtime limit is exceeded (instruction budget, call depth, etc.).
	*/
export class BudgetExceededError extends ScriptError {
	readonly kind: BudgetKind;

	constructor(
		message: string,
		kind: BudgetKind,
		options?: { span?: SourceSpan; code?: string }
	) {
		super(message, options);
		this.kind = kind;
	}
}
