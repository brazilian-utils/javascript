#!/usr/bin/env node

/**
 * Writes the examples the document field guide shows (`docs/guides/document-field.md`): one
 * focused example per document and framework, so a reader copies the CPF field, not a generic one
 * that has to be narrowed down first. Every file comes from a template in
 * `docs/snippets/document-field/templates`, filled in from the table below, together with the
 * `mask` function they share. One page runs them all in the browser, `docs/snippets/live`, told
 * which files to compile by its query string. The Check workflow fails when these are stale.
 *
 * Usage:
 *   node scripts/examples.ts
 */

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const EXAMPLE_DIRECTORY = join(ROOT, "docs", "snippets", "document-field");
const TEMPLATE_DIRECTORY = join(EXAMPLE_DIRECTORY, "templates");

type Document = {
	/** The kebab-case name of the document, which names its folder and its files. */
	kind: string;
	/** The name in the code, `Cpf` in `CpfField`. */
	name: string;
	/** What the reader sees: the label of the field and of the tab. */
	label: string;
	/** The complete format, which also tells the field when the value is complete. */
	placeholder: string;
	/** The formatter of the package, and the arguments after the value, if any. */
	format: string;
	/** The validator of the package, and the arguments after the value, if any. */
	validator: string;
	/** The parser of the package, which takes the mask off, and its arguments after the value. */
	parser: string;
	/** What a browser may fill the field with, `off` when there is no token for the document. */
	autocomplete: string;
	/** The `inputmode` of the field: an alphanumeric CNPJ needs a keyboard with letters. */
	inputMode: "numeric" | "text";
};

const DOCUMENTS: Document[] = [
	{
		kind: "cpf",
		name: "Cpf",
		label: "CPF",
		placeholder: "000.000.000-00",
		format: "formatCpf",
		validator: "isValidCpf",
		parser: "parseCpf",
		autocomplete: "off",
		inputMode: "numeric",
	},
	{
		kind: "cnpj",
		name: "Cnpj",
		label: "CNPJ",
		placeholder: "00.ABC.000/0001-00",
		format: "formatCnpj, { version: 2 }",
		validator: "isValidCnpj, { version: 2 }",
		parser: "parseCnpj, { version: 2 }",
		autocomplete: "off",
		inputMode: "text",
	},
	{
		kind: "cep",
		name: "Cep",
		label: "CEP",
		placeholder: "00000-000",
		format: "formatCep",
		validator: "isValidCep",
		parser: "parseCep",
		autocomplete: "postal-code",
		inputMode: "numeric",
	},
	{
		kind: "phone",
		name: "Phone",
		label: "Phone",
		placeholder: "(00) 00000-0000",
		format: 'formatPhone, { mask: "nanp" }',
		validator: "isValidPhone",
		parser: "parsePhone",
		autocomplete: "tel-national",
		inputMode: "numeric",
	},
];

/** The schema libraries the schema tab shows, each a template of its own. */
const SCHEMAS = ["zod", "valibot", "arktype", "standard"] as const;

/**
 * The frameworks, each with the extension of its field and form files and the name its mask file
 * takes: a hook, a directive or a module, whatever that framework reaches for.
 */
const FRAMEWORKS = [
	{ name: "react", field: "tsx", form: "tsx", mask: "use-mask.ts", base: "field.tsx" },
	{ name: "angular", field: "ts", form: "ts", mask: "mask.directive.ts", base: "field.ts" },
	{ name: "vue", field: "vue", form: "vue", mask: "mask.ts", base: "field.vue" },
] as const;

const PLACEHOLDER_PATTERN = /@@(\w+)@@/g;
const MASK_BODY_PATTERN = /^([ \t]*)@@maskBody@@$/m;

/**
 * @param {string} source - A function and the arguments after the value, `formatCnpj, { version: 2 }`.
 * @returns {{ functionName: string; rest: string }} The function on its own, and the remaining arguments.
 */
function split(source: string): { functionName: string; rest: string } {
	const [functionName = "", ...args] = source.split(", ");

	return { functionName, rest: args.length === 0 ? "" : `, ${args.join(", ")}` };
}

/**
 * @param {{ functionName: string; rest: string }} target - A function and its arguments after the value.
 * @param {string} value - What to pass as the value.
 * @returns {string} The call, `formatCnpj(value, { version: 2 })`.
 */
function call(
	{ functionName, rest }: { functionName: string; rest: string },
	value: string,
): string {
	return `${functionName}(${value}${rest})`;
}

/**
 * @param {Document} document - The document the example is about.
 * @returns {Record<string, string>} What every `@@name@@` of a template stands for.
 */
function values(document: Document): Record<string, string> {
	const format = split(document.format);
	const validator = split(document.validator);
	const parser = split(document.parser);
	// A function that takes options is wrapped, so that the mask can call it with a value alone.
	const parserExpression =
		parser.rest === "" ? parser.functionName : `(value: string) => ${call(parser, "value")}`;
	const formatter =
		format.rest === "" ? format.functionName : `(value: string) => ${call(format, "value")}`;

	return {
		kind: document.kind,
		Name: document.name,
		label: document.label,
		placeholder: document.placeholder,
		length: String(document.placeholder.length),
		inputMode: document.inputMode,
		autocomplete: document.autocomplete,
		names: [format.functionName, validator.functionName, parser.functionName].join(", "),
		fieldImports: `import { ${[format.functionName, parser.functionName].join(", ")} } from "@brazilian-utils/brazilian-utils";`,
		imports: `import { ${[format.functionName, validator.functionName].join(", ")} } from "@brazilian-utils/brazilian-utils";`,
		formImports: `import { ${validator.functionName} } from "@brazilian-utils/brazilian-utils";`,
		format: formatter,
		// The plain JavaScript example takes the same formatter without the type of its parameter.
		formatJs: formatter.replace("(value: string)", "(value)"),
		formatCall: call(format, "value"),
		formatValue: call(format, "value"),
		formatValueVue: call(format, "value.value"),
		formatSignal: call(format, "this.value()"),
		validator: call(validator, "value"),
		validatorPlain: call(validator, "value"),
		validatorValue: call(validator, "value.value"),
		validatorText: call(validator, "text.value"),
		validatorSignal: call(validator, "this.value()"),
		validatorControl: call(validator, "control.value"),
		validatorName: validator.functionName,
		// The schema is a schema of strings, so a validator that takes more than that is narrowed.
		standardValidator:
			validator.rest === ""
				? validator.functionName
				: `(value: string) => ${call(validator, "value")}`,
		// Inside a schema the validator is called on the value alone, wrapped when it takes options.
		validatorArrow:
			validator.rest === ""
				? validator.functionName
				: `(${document.kind}) => ${call(validator, document.kind)}`,
		// Valibot's `check` takes a validator of `string` alone, so the call is always wrapped.
		validatorLambda: `(${document.kind}) => ${call(validator, document.kind)}`,
		validatorContext: call(validator, document.kind),
		validatorOptions: validator.rest === "" ? "" : `\n  options:${validator.rest.slice(1)},`,
		parseInput: call(parser, "input.value"),
		parseMaskedEvent: call(parser, "event.currentTarget.value"),
		parseMasked: call(parser, "masked"),
		parse: parserExpression,
		parseMaskValue: call(parser, "maskValue(event)"),
		parseMaskedEventVue: call(parser, "(event.target as HTMLInputElement).value"),
		parseMaskedEventAngular: call(parser, "(event.target as HTMLInputElement).value"),
	};
}

/**
 * A template carries `@@placeholder@@` markers, so it is not the language its name says it is:
 * `schema/zod.ts` on its own does not parse as TypeScript. The extra `.tmpl` at the end keeps it
 * out of every tool that walks the repository for `.ts`/`.tsx` files, the declaration build of the
 * package included, while the extension before it still says what the filled in file will be.
 * @param {string} name - A file of `docs/snippets/document-field/templates`, without the `.tmpl`.
 * @returns {string} Its contents.
 */
function readTemplate(name: string): string {
	return readFileSync(join(TEMPLATE_DIRECTORY, `${name}.tmpl`), "utf8");
}

/**
 * @param {string} code - A block of code.
 * @param {number} spaces - How far to indent it.
 * @returns {string} The block, with every non-empty line indented.
 */
function indent(code: string, spaces: number): string {
	return code
		.split("\n")
		.map((line) => (line.trim() === "" ? line : " ".repeat(spaces) + line))
		.join("\n");
}

/** The mask, written once and inlined into each hook, directive and listener. */
const maskBody = readTemplate("mask-body.ts").trim();

/**
 * @param {string} template - The template, with `@@name@@` placeholders.
 * @param {Record<string, string>} substitutions - What each placeholder stands for.
 * @returns {string} The filled in template.
 */
function fill(template: string, substitutions: Record<string, string>): string {
	// The shared body is written once, indented to where the template asks for it.
	const body = template.replace(MASK_BODY_PATTERN, (_match, spaces: string) =>
		indent(maskBody, spaces.length),
	);

	return body.replaceAll(PLACEHOLDER_PATTERN, (match, name: string) => {
		const value = substitutions[name];

		if (value === undefined) throw new Error(`No value for ${match}`);

		return value;
	});
}

rmSync(join(EXAMPLE_DIRECTORY, "generated"), { force: true, recursive: true });

for (const document of DOCUMENTS) {
	const folder = join(EXAMPLE_DIRECTORY, "generated", document.kind);

	mkdirSync(folder, { recursive: true });

	for (const framework of FRAMEWORKS) {
		// A folder per framework: a reader copies one, and two of them name a file the same way.
		const frameworkFolder = join(folder, framework.name);

		mkdirSync(frameworkFolder, { recursive: true });

		writeFileSync(
			join(frameworkFolder, framework.base),
			fill(readTemplate(`${framework.name}/${framework.base}`), values(document)),
		);

		writeFileSync(
			join(frameworkFolder, framework.mask),
			fill(readTemplate(`${framework.name}/mask.ts`), {
				...values(document),
			}),
		);

		for (const [part, extension] of [
			["field", framework.field],
			["form", framework.form],
		] as const) {
			const template = readTemplate(
				`${framework.name}/${part === "field" ? "document-field" : part}.${extension}`,
			);
			const file = `${document.kind}-${part}.${extension}`;

			writeFileSync(join(frameworkFolder, file), fill(template, { ...values(document) }));
		}
	}

	mkdirSync(join(folder, "schema"), { recursive: true });

	for (const schema of SCHEMAS) {
		const template = readTemplate(`schema/${schema}.ts`);

		writeFileSync(
			join(folder, "schema", `${document.kind}-${schema}.ts`),
			fill(template, values(document)),
		);
	}

	mkdirSync(join(folder, "vanilla"), { recursive: true });

	writeFileSync(
		join(folder, "vanilla", `${document.kind}-field.html`),
		fill(readTemplate("vanilla/field.html"), values(document)),
	);
}

// The address guide types a CEP into the very field the document field guide builds, so that
// field and its mask are written there too, from the same templates. The guide shows neither: it
// says where they come from and gets on with the lookup.
const ADDRESS_DIRECTORY = join(ROOT, "docs", "snippets", "address-form");
const cep = DOCUMENTS.find((document) => document.kind === "cep");

if (cep === undefined) throw new Error("The address guide needs the CEP of the documents table");

for (const framework of FRAMEWORKS) {
	const folder = join(ADDRESS_DIRECTORY, framework.name);

	writeFileSync(
		join(folder, framework.mask),
		fill(readTemplate(`${framework.name}/mask.ts`), values(cep)),
	);

	writeFileSync(
		join(folder, framework.base),
		fill(readTemplate(`${framework.name}/${framework.base}`), values(cep)),
	);

	writeFileSync(
		join(folder, `cep-field.${framework.field}`),
		fill(readTemplate(`${framework.name}/document-field.${framework.field}`), values(cep)),
	);
}

// A page that points at a file which is not there renders whatever the server answers with, so
// the pages that show these examples are checked against what was just written.
const PAGES = [
	join(ROOT, "docs", "guides", "document-field.md"),
	join(ROOT, "docs", "pt-br", "guides", "document-field.md"),
	join(ROOT, "docs", "guides", "address-form.md"),
	join(ROOT, "docs", "pt-br", "guides", "address-form.md"),
	join(ROOT, "docs", "guides", "state-city.md"),
	join(ROOT, "docs", "pt-br", "guides", "state-city.md"),
	join(ROOT, "docs", "guides", "schema.md"),
	join(ROOT, "docs", "pt-br", "guides", "schema.md"),
];
const INCLUDE_PATTERN = /\]\((\.[^ )]+) ':include/g;
const FILE_DIV_PATTERN = /<div class="file"|<\/div>/g;

for (const page of PAGES) {
	const folder = join(page, "..");

	const markdown = readFileSync(page, "utf8");

	for (const [, target] of markdown.matchAll(INCLUDE_PATTERN)) {
		const file = join(folder, target ?? "");

		if (!existsSync(file)) throw new Error(`${page} includes ${target}, which is not there`);
	}

	// A file block left open swallows the next one, which then cannot be shown on its own.
	let open = 0;

	for (const [tag] of markdown.matchAll(FILE_DIV_PATTERN)) {
		open += tag === "</div>" ? -1 : 1;

		if (open > 1) throw new Error(`${page} has a file block inside another one`);
		if (open < 0) open = 0;
	}
}

console.log(`Wrote ${DOCUMENTS.length} documents × ${FRAMEWORKS.length + 1} frameworks`);
