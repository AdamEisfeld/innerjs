/**
	* Runtime value that can be returned to the host (JSON-like). No functions.
	*/
export type VMValue =
	| null
	| boolean
	| number
	| string
	| VMValue[]
	| { [k: string]: VMValue };

/**
	* Internal runtime value: VMValue plus function (not exposed to host).
	*/
export type RuntimeValue = VMValue | VMFunction;

export interface VMFunction {
	type: 'function';
	params: string[];
	body: import('../ast/nodes.js').BlockStatement;
	env: import('./environment.js').Environment;
}

export function isVMFunction(v: RuntimeValue): v is VMFunction {
	return typeof v === 'object' && v !== null && (v as VMFunction).type === 'function';
}

export function isVMValue(v: RuntimeValue): v is VMValue {
	if (isVMFunction(v)) return false;
	return true;
}

export function valueDepth(v: RuntimeValue, maxDepth: number): number {
	if (maxDepth <= 0) return 0;
	if (v === null || typeof v !== 'object') return 1;
	if (isVMFunction(v)) return 1;
	if (Array.isArray(v)) {
		let d = 1;
		for (const x of v) {
			const child = valueDepth(x as RuntimeValue, maxDepth - 1);
			if (child + 1 > d) d = child + 1;
		}
		return d;
	}
	let d = 1;
	for (const key of Object.keys(v)) {
		const child = valueDepth((v as Record<string, RuntimeValue>)[key]!, maxDepth - 1);
		if (child + 1 > d) d = child + 1;
	}
	return d;
}

export function assertVMValue(v: RuntimeValue): asserts v is VMValue {
	if (isVMFunction(v)) {
		throw new Error('Cannot pass function to host');
	}
}
