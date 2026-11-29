import { fileURLToPath } from "node:url";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import oxlint from "eslint-plugin-oxlint";

const eslintConfig = defineConfig([
	...nextVitals,
	...nextTs,
	// Override default ignores of eslint-config-next.
	globalIgnores([
		// Default ignores of eslint-config-next:
		".next/**",
		"out/**",
		"build/**",
		"next-env.d.ts",
		"coverage/**",
		"playwright-report/**",
		"test-results/**",
		"blob-report/**",
	]),
	// Disable the ESLint equivalents of rules enabled in Oxlint.
	...(await oxlint.buildFromConfigFile(
		fileURLToPath(new URL("./.oxlintrc.json", import.meta.url)),
	)),
]);

export default eslintConfig;
