import { test } from "vite-plus/test";

import { type Bench } from "./noop";

export {
	afterEach,
	beforeEach,
	describe,
	expect,
	expectTypeOf,
	it,
	test,
	vi,
} from "vite-plus/test";

const measure: Bench = (name, callback) => {
	test(name, async (context) => {
		await context.bench(name, callback).run();
	});
};

/**
 * In `npm run bench` (which sets `RUN_BENCHMARKS`) every benchmark is a test that measures the
 * callback with vitest's `bench` fixture. In a normal run, where vitest refuses that fixture, it
 * is registered as a todo test instead, so a `describe("<name> benchmarks")` block is never an
 * empty suite (which vitest reports as a failure) and shows up in the run as todo.
 */
export const bench: Bench =
	import.meta.env.RUN_BENCHMARKS === "1"
		? measure
		: (name): void => {
				test.todo(name);
			};
