# AST (Abstract Syntax Tree)

Defines the in-memory shape of a script after parsing. This folder contains only type definitions; there is no execution logic.

## Files

- **nodes.ts** – TypeScript types for the AST: `Program` (a list of statements), all `Statement` variants (Let, Assignment, ExpressionStatement, Return, If, For, FunctionDeclaration, Block), all `Expression` variants (Literal, Identifier, Binary, Unary, Call, Member, Index, ArrayLiteral, ObjectLiteral, Group, AssignmentExpr), `AssignTarget`, `BinaryOp`, and `SourceSpanNode`. Every node can carry an optional `span` for error reporting. Types only; no functions.

- **index.ts** – Re-exports the public node types.

## How it fits

The parser produces these nodes; the checker and VM consume them. The AST is the single representation of program structure between parse and run.
