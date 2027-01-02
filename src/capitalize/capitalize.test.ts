import * as fc from "fast-check";

import { expectNeverThrowsWithOptions } from "../_internals/test/properties";
import { describe, expect, expectTypeOf, test } from "../_internals/test/runtime";
import { capitalize, type CapitalizeOptions } from "./capitalize";

describe("capitalize", () => {
	describe("should capitalize", () => {
		test("when the value holds the default upper case words", () => {
			expect(capitalize("maria da silva ltda")).toBe("Maria da Silva LTDA");
			expect(capitalize("henrique viii")).toBe("Henrique VIII");
		});

		test("when the value does not contain preposition", () => {
			expect(capitalize("esponja vegetal")).toBe("Esponja Vegetal");
			expect(capitalize("refrigerante 1L")).toBe("Refrigerante 1l");
			expect(capitalize("JOAQUIM JOSÉ")).toBe("Joaquim José");
		});

		test("when the value does contain preposition", () => {
			expect(capitalize("esponja DE aço 60G")).toBe("Esponja de Aço 60g");
			expect(capitalize("fulano de tal")).toBe("Fulano de Tal");
			expect(capitalize("pão com manteiga")).toBe("Pão com Manteiga");
		});

		test("when the value does contain the contracted and the other prepositions", () => {
			expect(capitalize("casa para todos")).toBe("Casa para Todos");
			expect(capitalize("ASSOCIAÇÃO AO LADO")).toBe("Associação ao Lado");
			expect(capitalize("banco às margens")).toBe("Banco às Margens");
			expect(capitalize("carta pelo correio")).toBe("Carta pelo Correio");
			expect(capitalize("vista sobre o mar")).toBe("Vista sobre o Mar");
			expect(capitalize("ponte sob a chuva")).toBe("Ponte sob a Chuva");
			expect(capitalize("dias até a festa")).toBe("Dias até a Festa");
			expect(capitalize("mora num sítio")).toBe("Mora num Sítio");
			expect(capitalize("perante o juiz")).toBe("Perante o Juiz");
		});

		test("when a preposition is the first word, the last word or is followed by punctuation", () => {
			expect(capitalize("sobre a mesa")).toBe("Sobre a Mesa");
			expect(capitalize("até")).toBe("Até");
			expect(capitalize("rua para, 10")).toBe("Rua Para, 10");
		});

		test("when the name is a municipality that holds a word of the preposition list", () => {
			expect(capitalize("desterro de entre rios")).toBe("Desterro de Entre Rios");
			expect(capitalize("ENTRE RIOS DE MINAS")).toBe("Entre Rios de Minas");
		});

		test("when the value has a very long run of words", () => {
			const words = Array.from({ length: 50_000 }, () => "maria da silva").join(" ");
			const expected = Array.from({ length: 50_000 }, () => "Maria da Silva").join(" ");

			expect(capitalize(words)).toBe(expected);
		});

		test("when the company designation is written S.A with or without the final dot", () => {
			expect(capitalize("empresa s.a")).toBe("Empresa S.A");
			expect(capitalize("empresa s.a.")).toBe("Empresa S.A.");
			expect(capitalize("empresa sa")).toBe("Empresa Sa");
		});

		test("when the company designation LTDA is written with the final dot of an abbreviation", () => {
			expect(capitalize("empresa ltda.")).toBe("Empresa LTDA.");
			expect(capitalize("EMPRESA LTDA.")).toBe("Empresa LTDA.");
			expect(capitalize("empresa ltda. filial")).toBe("Empresa LTDA. Filial");
			expect(capitalize("fulano me ltda.")).toBe("Fulano ME LTDA.");
			expect(capitalize("fulano ltda.-me")).toBe("Fulano LTDA.-ME");
			expect(capitalize("empresa ltda.", { upperCaseWords: [] })).toBe("Empresa Ltda.");
		});

		test("when the value does contain short words", () => {
			expect(capitalize("a")).toBe("A");
			expect(capitalize("A B C")).toBe("A B C");
		});

		test("when the value does contain empty spaces", () => {
			expect(capitalize("")).toBe("");
			expect(capitalize(" ")).toBe("");
			expect(capitalize("esponja de    aço 60G")).toBe("Esponja de Aço 60g");
			expect(capitalize("  refrigerante 1l")).toBe("Refrigerante 1l");
		});

		test("when the value does contain upper case words", () => {
			expect(capitalize("doc da empresa ab", { upperCaseWords: ["DOC", "AB"] })).toBe(
				"DOC da Empresa AB",
			);
			expect(capitalize("doc inválido", { upperCaseWords: ["DOC"] })).toBe("DOC Inválido");
		});
		test("when the value does contain lower case words", () => {
			expect(capitalize("josé Ama MARIA", { lowerCaseWords: ["ama"] })).toBe("José ama Maria");
			expect(capitalize("josé Não Ama MARIA", { lowerCaseWords: ["não", "ama"] })).toBe(
				"José não ama Maria",
			);
		});

		test("when upper case words are provided in any case", () => {
			expect(capitalize("empresa ltda", { upperCaseWords: ["ltda"] })).toBe("Empresa LTDA");
			expect(capitalize("meu cpf e rg", { upperCaseWords: ["CPF", "Rg"] })).toBe("Meu CPF e RG");
		});

		test("when the value is a Brazilian personal name", () => {
			expect(capitalize("jose da silva")).toBe("Jose da Silva");
			expect(capitalize("JOSÉ DA SILVA")).toBe("José da Silva");
			expect(capitalize("de")).toBe("De");
		});

		test("when the value carries a company designation, upper cased by default", () => {
			expect(capitalize("empresa ltda")).toBe("Empresa LTDA");
			expect(capitalize("banco do brasil s.a.")).toBe("Banco do Brasil S.A.");
			expect(capitalize("casa de carnes s/a")).toBe("Casa de Carnes S/A");
			expect(capitalize("casa de carnes s/a comércio")).toBe("Casa de Carnes S/A Comércio");
			expect(capitalize("consultoria s/s")).toBe("Consultoria S/S");
			expect(capitalize("padaria e confeitaria me")).toBe("Padaria e Confeitaria ME");
			expect(capitalize("meu cpf e rg")).toBe("Meu CPF e RG");
			expect(capitalize("cep 01310-100")).toBe("CEP 01310-100");
		});

		test("when a word looks like a designation but is not one, or is a designation left out of the default list", () => {
			expect(capitalize("jose de sa")).toBe("Jose de Sa");
			expect(capitalize("eu vi maria")).toBe("Eu Vi Maria");
			expect(capitalize("diga-me")).toBe("Diga-Me");
		});

		test("when the value is a Brazilian address", () => {
			expect(capitalize("mogi-guaçu")).toBe("Mogi-Guaçu");
			expect(capitalize("santana/rs")).toBe("Santana/RS");
			expect(capitalize("porto alegre/rs")).toBe("Porto Alegre/RS");
			expect(capitalize("são paulo/sp")).toBe("São Paulo/SP");
		});

		test("when a state code ends the value after a spaced hyphen, an en dash or a comma, the Correios' 'Cidade – UF'", () => {
			expect(capitalize("brasília - df")).toBe("Brasília - DF");
			expect(capitalize("são paulo – sp")).toBe("São Paulo – SP");
			expect(capitalize("curitiba, pr")).toBe("Curitiba, PR");
			expect(capitalize("rua x, 10, centro, recife - pe")).toBe("Rua X, 10, Centro, Recife - PE");
			expect(capitalize("BRASÍLIA - DF", { upperCaseWords: [] })).toBe("Brasília - DF");
		});

		test("when a state code after those separators is not the last word, or the separator is not spaced, it is an ordinary word", () => {
			expect(capitalize("rs - centro")).toBe("Rs - Centro");
			expect(capitalize("brasília - df sul")).toBe("Brasília - Df Sul");
			expect(capitalize("brasília-df")).toBe("Brasília-Df");
			expect(capitalize("brasília -df")).toBe("Brasília -Df");
			expect(capitalize("brasília,df")).toBe("Brasília,Df");
			expect(capitalize("brasília - br")).toBe("Brasília - Br");
			expect(capitalize("- df")).toBe("- Df");
		});

		test("when a word is bound by an apostrophe or by punctuation", () => {
			expect(capitalize("santa bárbara d'oeste")).toBe("Santa Bárbara d'Oeste");
			expect(capitalize("SANTA BÁRBARA D'OESTE")).toBe("Santa Bárbara d'Oeste");
			expect(capitalize("joão d’ávila")).toBe("João d’Ávila");
			expect(capitalize("o'neill")).toBe("O'Neill");
			expect(capitalize("(empresa) ltda")).toBe("(Empresa) LTDA");
			expect(capitalize('"joão" silva')).toBe('"João" Silva');
			expect(capitalize("bairro:centro")).toBe("Bairro:Centro");
			expect(capitalize("rua b,número 10")).toBe("Rua B,Número 10");
			expect(capitalize("casa;lote [3]")).toBe("Casa;Lote [3]");
		});

		test("when a single letter follows an apostrophe, the English possessive, which stays in lower case", () => {
			expect(capitalize("bob's")).toBe("Bob's");
			expect(capitalize("habib's")).toBe("Habib's");
			expect(capitalize("mc donald's")).toBe("Mc Donald's");
			expect(capitalize("x'd")).toBe("X'd");
			expect(capitalize("sant'ana")).toBe("Sant'Ana");
		});

		test("when the elided particle d' is followed by an apostrophe and a word, wherever it appears", () => {
			expect(capitalize("d'oeste")).toBe("d'Oeste");
			expect(capitalize("dias d'ávila")).toBe("Dias d'Ávila");
			expect(capitalize("olho d'água do piauí")).toBe("Olho d'Água do Piauí");
			expect(capitalize("rua d'")).toBe("Rua D'");
			expect(capitalize("d''oeste")).toBe("D''Oeste");
		});

		test("when a word of the lower case list ends the value or is followed by punctuation, so it is a designator rather than a link between two words", () => {
			expect(capitalize("rua d")).toBe("Rua D");
			expect(capitalize("rua a, 100")).toBe("Rua A, 100");
			expect(capitalize("condomínio a, quadra d, lote o")).toBe("Condomínio A, Quadra D, Lote O");
			expect(capitalize("maria e joão")).toBe("Maria e João");
			expect(capitalize("maria e--joão")).toBe("Maria e--João");
			expect(capitalize("josé da silva")).toBe("José da Silva");
			expect(capitalize("de")).toBe("De");
			expect(capitalize("luiz von schmidt")).toBe("Luiz von Schmidt");
			expect(capitalize("são joão del rei")).toBe("São João del Rei");
		});

		test("when ME is the pronoun rather than the designation of a microempresa, which is written at the end of the name", () => {
			expect(capitalize("fulano comércio me")).toBe("Fulano Comércio ME");
			expect(capitalize("fulano me epp")).toBe("Fulano ME EPP");
			expect(capitalize("fulano ltda me")).toBe("Fulano LTDA ME");
			expect(capitalize("não-me-toque")).toBe("Não-Me-Toque");
			expect(capitalize("diga-me a verdade")).toBe("Diga-Me a Verdade");
			expect(capitalize("me e você")).toBe("Me e Você");
			expect(capitalize("me")).toBe("ME");
			expect(capitalize("envie-me, cpf")).toBe("Envie-Me, CPF");
			expect(capitalize("envie-me ltda")).toBe("Envie-Me LTDA");
			expect(capitalize("dê-me a mão")).toBe("Dê-Me a Mão");
			expect(capitalize("por favor, diga-me")).toBe("Por Favor, Diga-Me");
			expect(capitalize("fulano, me")).toBe("Fulano, ME");
			expect(capitalize("fulano/me")).toBe("Fulano/ME");
			expect(capitalize("fulano d’me")).toBe("Fulano d’Me");
			expect(capitalize("fulano d‘me")).toBe("Fulano d‘Me");
			expect(capitalize("fulano me cpf")).toBe("Fulano Me CPF");
			expect(capitalize("fulano me, epp")).toBe("Fulano Me, EPP");
			expect(capitalize("fulano me s/a")).toBe("Fulano ME S/A");
			expect(capitalize("fulano me s.a.")).toBe("Fulano ME S.A.");
			expect(capitalize("fulano me s/x")).toBe("Fulano Me S/X");
			expect(capitalize("fulano me s / a")).toBe("Fulano Me S / A");
			expect(capitalize("fulano me s a")).toBe("Fulano Me S A");
			expect(capitalize("fulano me epp ltda")).toBe("Fulano ME EPP LTDA");
			expect(capitalize("fulano me s/")).toBe("Fulano Me S/");
			expect(capitalize("fulano me epp", { upperCaseWords: ["ME"] })).toBe("Fulano Me Epp");
			expect(capitalize("fulano me s/a", { upperCaseWords: ["ME"] })).toBe("Fulano Me S/A");
			expect(capitalize("fulano me", { upperCaseWords: ["ME"] })).toBe("Fulano ME");
		});

		test("when a hyphen attaches ME to another designation", () => {
			expect(capitalize("fulano comércio ltda-me")).toBe("Fulano Comércio LTDA-ME");
			expect(capitalize("fulano s/a-me")).toBe("Fulano S/A-ME");
			expect(capitalize("fulano ltda-me epp")).toBe("Fulano LTDA-ME EPP");
			expect(capitalize("fulano ltda-me centro")).toBe("Fulano LTDA-Me Centro");
			expect(capitalize("fulano ltda-me", { upperCaseWords: ["ME"] })).toBe("Fulano Ltda-ME");
			expect(capitalize("-me")).toBe("-Me");
		});

		test("when the name carries a foreign particle", () => {
			expect(capitalize("luiz von schmidt")).toBe("Luiz von Schmidt");
			expect(capitalize("maria van der berg")).toBe("Maria van der Berg");
			expect(capitalize("são joão del rei")).toBe("São João del Rei");
			expect(capitalize("carlo di giovanni")).toBe("Carlo di Giovanni");
			expect(capitalize("von schmidt")).toBe("Von Schmidt");
		});

		test("when a word after a slash is not a state code, and when a state code has no slash before it", () => {
			expect(capitalize("santana/br")).toBe("Santana/Br");
			expect(capitalize("santana/xingu")).toBe("Santana/Xingu");
			expect(capitalize("santana rs")).toBe("Santana Rs");
		});

		test("when the value carries a roman numeral", () => {
			expect(capitalize("joão paulo ii")).toBe("João Paulo II");
			expect(capitalize("rua xv de novembro")).toBe("Rua XV de Novembro");
			expect(capitalize("avenida papa joão xxiii")).toBe("Avenida Papa João XXIII");
			expect(capitalize("rua xxiv de maio")).toBe("Rua XXIV de Maio");
			expect(capitalize("rua xxv de março")).toBe("Rua XXV de Março");
			expect(capitalize("praça xxix de junho")).toBe("Praça XXIX de Junho");
			expect(capitalize("rua xxxi de março")).toBe("Rua XXXI de Março");
			expect(capitalize("capítulo xxxix")).toBe("Capítulo XXXIX");
		});

		test("when a roman numeral is past XXXIX, uses a letter other than I, V and X, or is VI, it is an ordinary word", () => {
			expect(capitalize("capítulo xl")).toBe("Capítulo Xl");
			expect(capitalize("eu li o livro")).toBe("Eu Li o Livro");
			expect(capitalize("eu vi maria")).toBe("Eu Vi Maria");
		});

		test("when a word list given in the options replaces the default one", () => {
			expect(capitalize("empresa ltda", { upperCaseWords: [] })).toBe("Empresa Ltda");
			expect(capitalize("jose da silva", { lowerCaseWords: [] })).toBe("Jose Da Silva");
			expect(capitalize("banco do brasil s.a.", { upperCaseWords: ["s.a."] })).toBe(
				"Banco do Brasil S.A.",
			);
			expect(capitalize("santana/rs", { upperCaseWords: [] })).toBe("Santana/RS");
		});

		test("when the value contains whitespace other than a space", () => {
			expect(capitalize("joao\tsilva")).toBe("Joao Silva");
			expect(capitalize("joao\n\nsilva")).toBe("Joao Silva");
			expect(capitalize("  joao \t\n silva  ")).toBe("Joao Silva");
		});

		test("when the value contains hyphens or slashes", () => {
			expect(capitalize("MOGI-GUAÇU")).toBe("Mogi-Guaçu");
			expect(capitalize("SANTANA/RS")).toBe("Santana/RS");
			expect(capitalize("SANTANA/RS", { upperCaseWords: ["rs"] })).toBe("Santana/RS");
			expect(capitalize("sÃo josÉ do rio-preto")).toBe("São José do Rio-Preto");
			expect(capitalize("de-facto")).toBe("De-Facto");
			expect(capitalize("rio-de-janeiro")).toBe("Rio-de-Janeiro");
			expect(capitalize("a - b")).toBe("A - B");
		});

		test("when a leading hyphen or slash is not itself counted as a word, so the preposition right after it is still the first word and keeps its capital", () => {
			expect(capitalize("-de paula")).toBe("-De Paula");
			expect(capitalize("/de paula")).toBe("/De Paula");
		});

		test("when the first letter changes length between cases: the dotted İ is one character in upper case and two in lower case, and a letter whose upper case is two letters keeps its case", () => {
			expect(capitalize("İSTANBUL")).toBe("İstanbul");
			expect(capitalize("İ")).toBe("İ");
			expect(capitalize(capitalize("İ"))).toBe("İ");
			expect(capitalize("i\u0307stanbul")).toBe("I\u0307stanbul");
			expect(capitalize("straße")).toBe("Straße");
			expect(capitalize("ßa")).toBe("ßa");
			expect(capitalize("ﬁm")).toBe("ﬁm");
			expect(capitalize("ǆemal")).toBe("Ǆemal");
		});

		test("when consecutive separators produce an empty token, which must not be counted as a word either", () => {
			expect(capitalize("--de paula")).toBe("--De Paula");
		});
	});

	test("should return an empty string when the value is not a string", () => {
		// @ts-expect-error: intentionally invalid input
		expect(capitalize(null)).toBe("");
		// @ts-expect-error: intentionally invalid input
		expect(capitalize()).toBe("");
		// @ts-expect-error: intentionally invalid input
		expect(capitalize(123)).toBe("");
	});

	describe("should fall back to the defaults when a word list is malformed", () => {
		test("when the word list is not an array", () => {
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { lowerCaseWords: null })).toBe("Jose da Silva");
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { upperCaseWords: null })).toBe("Jose da Silva");
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { lowerCaseWords: "ab" })).toBe("Jose da Silva");
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { upperCaseWords: 1 })).toBe("Jose da Silva");
		});

		test("when the word list holds a value that is not a string", () => {
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { lowerCaseWords: [null] })).toBe("Jose Da Silva");
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { upperCaseWords: [1] })).toBe("Jose da Silva");
			// @ts-expect-error: intentionally invalid input
			expect(capitalize("jose da silva", { lowerCaseWords: [1, "da"] })).toBe("Jose da Silva");
		});
	});

	describe("properties", () => {
		const nulls = fc.constant(null);
		const wordListMembers = fc.oneof(fc.string(), fc.integer(), nulls);
		const wordLists = fc.oneof(nulls, fc.string(), fc.integer(), fc.array(wordListMembers));
		const optionRecord = fc.record(
			{ lowerCaseWords: wordLists, upperCaseWords: wordLists },
			{ requiredKeys: [] },
		);
		const hostileOptions = fc.oneof(fc.anything(), optionRecord);

		test("should never throw, regardless of the input", () => {
			expectNeverThrowsWithOptions(capitalize, fc.anything(), hostileOptions);
		});

		const idempotent = fc.property(fc.string({ unit: "grapheme" }), (value) => {
			const once = capitalize(value);

			expect(capitalize(once)).toBe(once);
		});

		test("should be idempotent on its own output", () => {
			fc.assert(idempotent);
		});

		test("should be idempotent on the run that once drew the dotted İ", () => {
			fc.assert(idempotent, { seed: 1_258_609_463, path: "43:11" });
		});

		test("should never produce leading, trailing or doubled whitespace", () => {
			fc.assert(
				fc.property(fc.string({ unit: "grapheme" }), (value) => {
					expect(capitalize(value)).not.toMatch(/^\s|\s$|\s{2}/);
				}),
			);
		});
	});
});

describe("capitalize types", () => {
	test("should take a string and options and return a string", () => {
		expectTypeOf(capitalize).parameter(0).toEqualTypeOf<string>();
		expectTypeOf(capitalize).parameter(1).toEqualTypeOf<CapitalizeOptions | undefined>();
		expectTypeOf<CapitalizeOptions["lowerCaseWords"]>().toEqualTypeOf<string[] | undefined>();
		expectTypeOf<CapitalizeOptions["upperCaseWords"]>().toEqualTypeOf<string[] | undefined>();
		expectTypeOf(capitalize).returns.toEqualTypeOf<string>();
	});
});
