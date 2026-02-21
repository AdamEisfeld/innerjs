import { BudgetExceededError } from '../errors/budget.js';
import type { SourceSpan } from '../errors/types.js';
import type { RuntimeValue } from './values.js';
import { valueDepth } from './values.js';

export interface Budgets {
	maxInstructions: number;
	maxCallDepth: number;
	maxArrayLength: number;
	maxObjectKeys: number;
	maxValueDepth: number;
	maxStringLength: number;
}

export const DEFAULT_BUDGETS: Budgets = {
	maxInstructions: 1_000_000,
	maxCallDepth: 100,
	maxArrayLength: 100_000,
	maxObjectKeys: 100_000,
	maxValueDepth: 100,
	maxStringLength: 1_000_000,
};

export function checkArrayLength(length: number, budgets: Budgets, span?: SourceSpan): void {
	if (length > budgets.maxArrayLength) {
		throw new BudgetExceededError(
			`Array length ${length} exceeds maximum ${budgets.maxArrayLength}`,
			'maxArrayLength',
			{ span }
		);
	}
}

export function checkObjectKeys(count: number, budgets: Budgets, span?: SourceSpan): void {
	if (count > budgets.maxObjectKeys) {
		throw new BudgetExceededError(
			`Object key count ${count} exceeds maximum ${budgets.maxObjectKeys}`,
			'maxObjectKeys',
			{ span }
		);
	}
}

export function checkValueDepth(value: RuntimeValue, budgets: Budgets, span?: SourceSpan): void {
	const depth = valueDepth(value, budgets.maxValueDepth + 1);
	if (depth > budgets.maxValueDepth) {
		throw new BudgetExceededError(
			`Value depth ${depth} exceeds maximum ${budgets.maxValueDepth}`,
			'maxValueDepth',
			{ span }
		);
	}
}

export function checkStringLength(length: number, budgets: Budgets, span?: SourceSpan): void {
	if (length > budgets.maxStringLength) {
		throw new BudgetExceededError(
			`String length ${length} exceeds maximum ${budgets.maxStringLength}`,
			'maxStringLength',
			{ span }
		);
	}
}
