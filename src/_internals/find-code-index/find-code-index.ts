import { readCodeTable } from "../read-code-table/read-code-table";

/**
 * Finds a code in a lookup table packed by the generator (`packCodes` in
 * `scripts/lookup-table.ts`): the code width, a colon, then each code as its difference from the
 * one before it, in base 36 and separated by commas (`"3:1,2,1"` holds `"001"`, `"003"` and
 * `"004"`). A validator bundles that string alone, and a getter reads the description at the same
 * index of the aligned descriptions array, which only the getter bundles. The table is unpacked
 * once, on its first lookup, and searched by bisection.
 *
 * Only a code of exactly the table width, digits only, can be found.
 *
 * @param {string} codes - The packed table.
 * @param {string} code - The code to look for, already normalized to the width of the table.
 * @returns {number} The index of the code in the table, `-1` when it is not listed.
 *
 * @example
 * ```typescript
 * findCodeIndex("3:1,2,1", "003"); // 1
 * findCodeIndex("3:1,2,1", "002"); // -1
 * findCodeIndex("3:1,2,1", "03"); // -1, not 3 digits
 * ```
 */
export const findCodeIndex = (codes: string, code: string): number => {
	const { width, values } = readCodeTable(codes);

	if (code.length !== width || !/^\d+$/.test(code)) return -1;

	const value = Number(code);
	let low = 0;
	let high = values.length;

	while (low < high) {
		// Stryker disable next-line BitwiseOperator: the sum of two indexes of a table never reaches 2^31, so the signed and the unsigned shift give the same middle.
		const middle = (low + high) >>> 1;

		if (values[middle] < value) low = middle + 1;
		else high = middle;
	}

	return values[low] === value ? low : -1;
};
