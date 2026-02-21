# Parser

Turns a token list into an AST (`Program`). Uses a statement-level parser and a Pratt (precedence-climbing) expression parser.

## Files

- **stream.ts** – `TokenStream`: wraps the token array with `current()`, `advance()`, `atEOF()`, `expect(kind)` (advance or throw `ParseError`), and `consume(kind)` (advance if match, return boolean). Used by both the statement parser and the Pratt expression parser.

- **pratt.ts** – Expression parsing with precedence levels: assignment lowest, then `||`, `&&`, `===`/`!==`, comparison, `+`/`-`, `*`/`/`/`%`, unary `!`/`-`, then call/member/index. `parseExpression(stream, minPrec)` returns an `Expression`. At the highest precedence it parses primaries (literals, identifier, `(expr)`, `[..]`, `{ key: expr }`) and then postfix chains (call, `.prop`, `[index]`). Infix operators are left-associative; assignment is right-associative. `parsePrimary()` handles literals, identifiers, groups, and array/object literals. Attaches `span` to nodes via `withSpan`.

- **parser.ts** – `parse(tokens): Program`. Builds a `TokenStream`, then repeatedly calls `parseStatement(stream)` until EOF. The statement parser is keyword-driven: `let` → Let; `return` → Return; `if` → If (with optional else-if chain and else); `for` → For (init, test, update, body); `function` → FunctionDeclaration; `{` → Block; otherwise it parses an expression and semicolon, then treats it as AssignmentStatement if the expression was an assignment, else ExpressionStatement. A block is `{`, zero or more statements, and `}`.

- **index.ts** – Re-exports `parse`, `parseExpression`, and `TokenStream`.

## How it fits

Tokens from the lexer go into the parser; the parser produces an AST (`Program`). That AST is then passed to the checker and, if valid, to the VM.
