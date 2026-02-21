import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import commonjs from '@rollup/plugin-commonjs';

export default defineConfig({
	plugins: [react()],
	build: {
		commonjsOptions: {
			include: [/innerjs/, /node_modules/],
			transformMixedEsModules: true,
		},
		rollupOptions: {
			plugins: [commonjs()],
		},
	},
	optimizeDeps: {
		include: ['innerjs'],
	},
});
