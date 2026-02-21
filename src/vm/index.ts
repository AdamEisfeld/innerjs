export { run, evaluateExpression, type RunState } from './interpreter.js';
export { Environment } from './environment.js';
export { DEFAULT_BUDGETS, type Budgets } from './limits.js';
export type { RuntimeValue, VMValue, VMFunction } from './values.js';
export { isVMFunction, isVMValue } from './values.js';
