# Lexer

Turns raw source text into a stream of tokens with source spans. No parsing or grammar structure—only tokenization.

## Files

- **tokens.ts** – `TokenKind` enum (keywords, literals, operators, punctuation) and `Token` type (`kind`, optional `value` for numbers/strings/identifiers, `span`). The `KEYWORDS` map turns identifier text into a keyword kind.

- **lexer.ts** – `tokenize(source: string): Token[]`. Single pass over the string: skip whitespace, then recognize numbers, double-quoted strings (with escapes), identifiers/keywords, multi-char operators (`===`, `!==`, `<=`, `>=`, `&&`, `||`), and single characters. Emits tokens with `SourceSpan`; throws `ParseError` on invalid input (e.g. unterminated string, unexpected character). Appends an EOF token at the end.

- **index.ts** – Re-exports `tokenize`, `TokenKind`, `KEYWORDS`, and the `Token` type.

## How it fits

Pipeline: source → lexer → tokens → parser. The lexer produces a flat token list that the parser consumes; it does not interpret grammar.
