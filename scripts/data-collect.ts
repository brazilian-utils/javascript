#!/usr/bin/env node

/**
 * Joins what several runs of `node scripts/data.ts --report=<path>` rebuilt, each in a machine of
 * its own, into this checkout. The official sources refuse some GitHub Actions runners, by their
 * address, and answer others, so the `Update datasets` workflow tries on a few at once and keeps
 * what any of them got.
 *
 * Usage:
 *   node scripts/data-collect.ts <directory>
 *     Each subdirectory of `<directory>` holds the `report.json` of one run and, at their paths in
 *     the repository, the files of the datasets. The files of every dataset some run rebuilt are
 *     copied over; one that none did keeps its files, is reported and, unless its source is known
 *     to refuse every runner, sets the `missing` output the workflow fails on.
 */

import { appendFileSync, cpSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { DATASET_FILES } from "./dataset-files.ts";

const REPORT_FILE = "report.json";

/**
 * The datasets that are only warned about while no runner can connect to their source: the CONFAZ
 * (`cest`, `cfop`) has never accepted a connection from GitHub Actions, and the DATASUS (`cid10`)
 * drops most of them, for an archive pinned by its digest, which a download cannot change.
 */
const UNREACHABLE_FROM_ACTIONS = new Set(["cest", "cfop", "cid10"]);

const [directory] = process.argv.slice(2);

if (directory === undefined) throw new Error("Usage: node scripts/data-collect.ts <directory>");

const readReport = (run: string): Map<string, unknown> => {
	const report: unknown = JSON.parse(readFileSync(resolve(run, REPORT_FILE), "utf8"));

	if (typeof report !== "object" || report === null) throw new Error(`${run} has no valid report`);

	return new Map(Object.entries(report));
};

const runs = readdirSync(directory)
	.sort()
	.map((name) => resolve(directory, name))
	.filter((run) => existsSync(resolve(run, REPORT_FILE)))
	.map((run) => ({ run, outcomes: readReport(run) }));

const datasets = Object.keys(DATASET_FILES).filter((dataset) =>
	runs.some(({ outcomes }) => outcomes.has(dataset)),
);

if (datasets.length === 0) throw new Error(`${directory} has no report of a dataset`);

const refused: string[] = [];
const missing: string[] = [];

for (const dataset of datasets) {
	const source = runs.find(({ outcomes }) => outcomes.get(dataset) === "rebuilt");

	if (source === undefined) {
		const isRefused =
			UNREACHABLE_FROM_ACTIONS.has(dataset) &&
			runs.every(({ outcomes }) => outcomes.get(dataset) === "unreachable");

		(isRefused ? refused : missing).push(dataset);
	} else {
		for (const file of DATASET_FILES[dataset] ?? []) {
			cpSync(resolve(source.run, file), resolve(import.meta.dirname, "..", file));
		}
	}
}

console.log(`Rebuilt ${datasets.length - refused.length - missing.length} of ${datasets.length}`);

if (refused.length > 0) {
	console.log(
		`::warning title=Datasets not checked::Their sources refused every runner. Refresh them from a network in Brazil: npm run build:data -- ${refused.join(" ")}`,
	);
}

if (missing.length > 0) {
	console.log(`::error title=Datasets not rebuilt::No runner got ${missing.join(", ")}`);
}

const output = process.env["GITHUB_OUTPUT"];

if (output !== undefined) appendFileSync(output, `missing=${missing.join(" ")}\n`);
