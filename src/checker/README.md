# Checker

One-pass static validation of the AST before execution. Ensures the program is well-formed and within optional size limits.

## Files

- **checker.ts** – `check(ast: Program, options?: CheckOptions): void`. Walks the entire AST (program, then every statement and expression). For each node it optionally increments a node counter and throws `ValidationError` if over `maxASTNodes`; for number literals, it throws if the value is not finite (NaN/Infinity). No other semantic checks in the MVP (e.g. no type inference). Uses recursive helpers `checkStatement` and `checkExpression`.

- **index.ts** – Re-exports `check` and `CheckOptions`.

## How it fits

After parse, the runner calls `check(ast)`. If it returns, the AST is considered valid for execution; the VM can assume literals are finite and (optionally) that AST size was bounded.
