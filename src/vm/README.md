# VM (Virtual Machine)

Executes the AST in an isolated environment with budgets. Implements scopes, function calls, and all expression/statement semantics; returns JSON-like values and enforces runtime limits.

## Files

- **values.ts** – `VMValue` is the host-facing type: null, boolean, number, string, array, object (no functions). `RuntimeValue` = VMValue | `VMFunction`. `VMFunction` is a closure: params, body block, and captured `Environment`. Helpers: `isVMFunction`, `isVMValue`, `valueDepth()` for nested structure depth, `assertVMValue` for the host boundary.

- **limits.ts** – `Budgets` interface and `DEFAULT_BUDGETS`. Functions that throw `BudgetExceededError` when a limit is exceeded: `checkArrayLength`, `checkObjectKeys`, `checkValueDepth`, `checkStringLength`. Used by the interpreter when creating values or on each instruction tick.

- **environment.ts** – `Environment`: a scope frame with a parent. `declare(name, value)` for let/params; `get(name)` walks the parent chain; `set(name, value)` updates the first frame that has the name; `has(name)`; `child()` creates a nested scope. Used for global scope, function scope, and block scope.

- **interpreter.ts** – Core execution. `createEvaluator(options)` returns `{ runStatements, evaluateExpr }` that share an instruction counter, call depth, and budgets. Each expression/statement evaluation calls `tick()` and can throw `BudgetExceededError`. `evaluateExpr` handles every expression kind (literals, identifiers, binary/unary, call, member/index, array/object literals, assignment); `runStatements` handles Let, Assignment, ExpressionStatement, Return (throws `ReturnThrow` to unwind), If/ElseIf/Else, For (child env, init then loop with test/body/update), FunctionDeclaration (create VMFunction and declare), Block (child env, run body). Function calls use a child environment for parameters and check call depth. Truthiness, strict equality, and numeric/string semantics (e.g. division by zero, finite-only) are implemented here. `run(ast, env, options)` runs the program’s top-level statements; `evaluateExpression(expr, env, options)` evaluates a single expression. The exported `ReturnThrow` is used by the runner to capture return values from `call()`.

- **index.ts** – Re-exports `run`, `evaluateExpression`, `RunState`, `Environment`, `DEFAULT_BUDGETS`, `Budgets`, value types, and `isVMFunction` / `isVMValue`.

## How it fits

The checker-validated AST and a root `Environment` are passed to `run()` (e.g. from the Runner). The VM executes statements and expressions, respects budgets, and produces VMValues; the Runner catches `ReturnThrow` and returns the value to the host.
