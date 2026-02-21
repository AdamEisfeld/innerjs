import type { RuntimeValue } from './values.js';

export class Environment {
	private bindings = new Map<string, RuntimeValue>();
	constructor(private parent: Environment | null = null) {}

	declare(name: string, value: RuntimeValue): void {
		this.bindings.set(name, value);
	}

	get(name: string): RuntimeValue | undefined {
		const v = this.bindings.get(name);
		if (v !== undefined) return v;
		return this.parent?.get(name);
	}

	set(name: string, value: RuntimeValue): boolean {
		if (this.bindings.has(name)) {
			this.bindings.set(name, value);
			return true;
		}
		return this.parent?.set(name, value) ?? false;
	}

	has(name: string): boolean {
		return this.bindings.has(name) || (this.parent?.has(name) ?? false);
	}

	child(): Environment {
		return new Environment(this);
	}
}
