/**
 * What became of a dataset in one run of `scripts/data.ts`: `unreachable` when no connection to its
 * source could be opened, `failed` when anything else went wrong.
 */
export type DatasetOutcome = "rebuilt" | "unreachable" | "failed";

/**
 * The files each dataset generator writes, relative to the repository root, by the name of its
 * script (`scripts/<name>.ts`).
 */
export const DATASET_FILES: Record<string, readonly string[]> = {
	"area-codes": ["./src/_internals/constants/municipality-area-codes.ts"],
	banks: ["./src/_internals/constants/bank-codes.ts", "./src/_internals/constants/banks.ts"],
	cbo: ["./src/_internals/constants/cbo-descriptions.ts", "./src/_internals/constants/cbo.ts"],
	cest: ["./src/_internals/constants/cest-descriptions.ts", "./src/_internals/constants/cest.ts"],
	cfop: ["./src/_internals/constants/cfop-descriptions.ts", "./src/_internals/constants/cfop.ts"],
	cid10: [
		"./src/_internals/constants/cid10-descriptions.ts",
		"./src/_internals/constants/cid10.ts",
	],
	cities: [
		"./src/_internals/constants/municipality-codes.ts",
		"./src/_internals/constants/municipality-names.ts",
	],
	cnae: ["./src/_internals/constants/cnae-descriptions.ts", "./src/_internals/constants/cnae.ts"],
	"ibs-cbs": [
		"./src/_internals/constants/class-trib-codes.ts",
		"./src/_internals/constants/class-trib.ts",
		"./src/_internals/constants/ibs-cbs.ts",
	],
	isbn: ["./src/_internals/constants/isbn-ranges.ts"],
	"legal-natures": [
		"./src/_internals/constants/legal-nature-codes.ts",
		"./src/is-valid-legal-nature/constants.ts",
	],
	nbs: ["./src/_internals/constants/nbs-descriptions.ts", "./src/_internals/constants/nbs.ts"],
	ncm: ["./src/is-valid-ncm/constants.ts"],
	"service-items": [
		"./src/_internals/constants/service-item-descriptions.ts",
		"./src/_internals/constants/service-items.ts",
	],
	states: ["./src/_internals/constants/state-codes.ts", "./src/_internals/constants/states.ts"],
};
