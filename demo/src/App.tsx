import { useState } from 'react';
import { Runner } from 'innerjs';
import type { VMValue } from 'innerjs';

const DEFAULT_SCRIPT = `function main() {
	return 1 + 2;
}
`;

function formatOutput(value: VMValue): string {
	if (value === null) return 'null';
	if (typeof value === 'boolean') return value ? 'true' : 'false';
	if (typeof value === 'number') return String(value);
	if (typeof value === 'string') return value;
	return JSON.stringify(value, null, 2);
}

function formatError(err: unknown): string {
	if (!(err instanceof Error)) return String(err);
	const scriptErr = err as { line?: number; column?: number };
	const loc =
		scriptErr.line != null && scriptErr.column != null
			? ` at line ${scriptErr.line}, column ${scriptErr.column}`
			: '';
	return err.message + loc;
}

export default function App() {
	const [script, setScript] = useState(DEFAULT_SCRIPT);
	const [output, setOutput] = useState<string>('');

	function handleRun() {
		try {
			const runner = new Runner();
			runner.load(script);
			const result = runner.call('main', []);
			setOutput(formatOutput(result));
		} catch (err) {
			setOutput('Error: ' + formatError(err));
		}
	}

	return (
		<div className="app">
			<h1>InnerJS Demo</h1>
			<p>Define a <code>main()</code> function and click Run.</p>
			<textarea
				className="script-input"
				value={script}
				onChange={(e) => setScript(e.target.value)}
				spellCheck={false}
			/>
			<button type="button" className="run-button" onClick={handleRun}>
				Run
			</button>
			<div className="output-section">
				<label>Output</label>
				<pre className="output">{output || '(no output)'}</pre>
			</div>
		</div>
	);
}
