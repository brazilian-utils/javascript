#!/usr/bin/env node

/**
 * Rebuilds the embedded datasets from their official sources, then lints and formats the
 * generated files.
 *
 * Usage:
 *   node scripts/data.ts [--report=<path>] [dataset...]
 *     Rebuild every dataset, or only the named ones (`ncm`, `cbo`, ..., the generator file names
 *     without `.ts`). A generator that fails runs once more after `RETRY_DELAY_MS`; one that still
 *     fails leaves its files untouched, is named on stderr and makes the script exit with 1, after
 *     the files of the others are written. With `--report`, the outcome of each dataset is also
 *     written as JSON, for `scripts/data-collect.ts`.
 */

import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { DATASET_FILES, type DatasetOutcome } from "./dataset-files.ts";
import { UNREACHABLE_EXIT_CODE } from "./lookup-table.ts";

const REPORT_FLAG = "--report=";

/** How long to wait before the second attempt at the generators that failed. */
const RETRY_DELAY_MS = 30_000;

/** How long a generator may take: a source that drops the packets otherwise holds it for minutes. */
const GENERATOR_TIMEOUT_MS = 90_000;

const scriptsDirectory = import.meta.dirname;

const run = (command: string, args: string[], timeout?: number): Promise<number | null> =>
	new Promise((_resolve) => {
		const child = spawn(command, args, {
			stdio: "inherit",
			timeout,
		});

		child.on("close", (code) => {
			_resolve(code);
		});
		child.on("error", () => {
			_resolve(1);
		});
	});

const readOutcome = (code: number | null): DatasetOutcome => {
	if (code === 0) return "rebuilt";

	return code === UNREACHABLE_EXIT_CODE ? "unreachable" : "failed";
};

const rebuild = async (dataset: string): Promise<[string, DatasetOutcome]> => {
	const generator = resolve(scriptsDirectory, `${dataset}.ts`);
	const code = await run("node", [generator], GENERATOR_TIMEOUT_MS);

	if (code === null) {
		console.error(`${dataset}.ts: stopped after ${GENERATOR_TIMEOUT_MS / 1000}s`);
	}

	return [dataset, readOutcome(code)];
};

const args = process.argv.slice(2);
const report = args.find((arg) => arg.startsWith(REPORT_FLAG))?.slice(REPORT_FLAG.length);
const requested = args
	.filter((arg) => !arg.startsWith(REPORT_FLAG))
	.map((name) => name.replace(/\.ts$/, ""));
const known = Object.keys(DATASET_FILES);
const unknown = requested.filter((name) => !known.includes(name));

if (unknown.length > 0) {
	console.error(`Unknown datasets: ${unknown.join(", ")}. Known: ${known.join(", ")}.`);
	process.exit(1);
}

const selected =
	requested.length === 0 ? known : known.filter((dataset) => requested.includes(dataset));
const outcomes = new Map(await Promise.all(selected.map((dataset) => rebuild(dataset))));
const listMissing = (): string[] =>
	selected.filter((dataset) => outcomes.get(dataset) !== "rebuilt");
const pending = listMissing();

if (pending.length > 0) {
	console.error(`Retrying in ${RETRY_DELAY_MS / 1000}s: ${pending.join(", ")}`);
	await delay(RETRY_DELAY_MS);

	const retried = await Promise.all(pending.map((dataset) => rebuild(dataset)));

	for (const [dataset, outcome] of retried) outcomes.set(dataset, outcome);
}

const missing = listMissing();

if (missing.length > 0) {
	console.error(`Failed to rebuild: ${missing.join(", ")}`);
}

if (report !== undefined) {
	await writeFile(report, JSON.stringify(Object.fromEntries(outcomes)));
}

const generatedFiles = Object.values(DATASET_FILES).flat();

// Lint and format before checking the generators, so a failing generator never leaves
// unformatted files behind in the working tree. `vp fmt` runs last because `vp lint --fix`
// rewrites code without reformatting it.
const lintResult = await run("vp", ["lint", "--fix", ...generatedFiles]);
const formatResult = await run("vp", ["fmt", "--write", ...generatedFiles]);

if (missing.length > 0 || lintResult !== 0 || formatResult !== 0) {
	process.exit(1);
}

process.exit(0);
