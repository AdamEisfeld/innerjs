# Errors

Shared error types used across the pipeline. All carry optional source location and use safe, non-leaky messages.

## Files

- **types.ts** – `SourceSpan` (line/column, optional end) and the base `ScriptError` class (message, optional span/code, `location` getter). All script errors extend this.

- **parse.ts** – `ParseError` for invalid syntax (unexpected token, unterminated string, etc.).

- **validation.ts** – `ValidationError` for static checks (e.g. NaN/Infinity literals, AST size limits).

- **runtime.ts** – `RuntimeError` (e.g. undefined variable) and `TypeError` (e.g. not a function, wrong type for an operation).

- **budget.ts** – `BudgetExceededError` when a limit is exceeded (instructions, call depth, array/object size, value depth, string length), plus the `BudgetKind` type.

- **index.ts** – Re-exports span types, the base error class, and all concrete error classes.

## How it fits

The lexer and parser throw `ParseError`; the checker throws `ValidationError`; the VM throws `RuntimeError`, `TypeError`, and `BudgetExceededError`. Spans allow the host to show line/column in the UI or logs.
