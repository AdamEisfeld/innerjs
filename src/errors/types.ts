/**
	* Source location for error reporting. All spans are 1-based line/column.
	*/
export interface SourceSpan {
	line: number;
	column: number;
	endLine?: number;
	endColumn?: number;
}

export interface ErrorWithSpan {
	message: string;
	line: number;
	column: number;
	endLine?: number;
	endColumn?: number;
	code?: string;
}

function formatSpan(span: Pick<SourceSpan, 'line' | 'column' | 'endLine' | 'endColumn'>): string {
	if (span.endLine != null && span.endColumn != null) {
		return `${span.line}:${span.column}-${span.endLine}:${span.endColumn}`;
	}
	return `${span.line}:${span.column}`;
}

/**
	* Base class for script errors with optional source location.
	* Messages are safe (no internal stack or host data).
	*/
export abstract class ScriptError extends Error {
	readonly line: number;
	readonly column: number;
	readonly endLine?: number;
	readonly endColumn?: number;
	readonly code?: string;

	constructor(
		message: string,
		options?: { span?: SourceSpan; code?: string }
	) {
		super(message);
		this.name = this.constructor.name;
		Object.setPrototypeOf(this, new.target.prototype);
		this.line = options?.span?.line ?? 0;
		this.column = options?.span?.column ?? 0;
		this.endLine = options?.span?.endLine;
		this.endColumn = options?.span?.endColumn;
		this.code = options?.code;
	}

	get location(): string {
		return formatSpan(this);
	}
}
