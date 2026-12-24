import { type expectTypeOf as vitestExpectTypeOf } from "vite-plus/test";

export type Bench = (name: string, callback: () => void) => void;

const chain: unknown = new Proxy(() => chain, { apply: () => chain, get: () => chain });

/**
 * Runtime stand-in for vitest's `expectTypeOf` on Bun and Deno: every call and property access
 * returns the same chainable no-op, so a `describe("<name> types")` block runs without effect
 * there. The assertions themselves are checked statically by `vp check`, which type-checks the
 * test files too.
 */
export const expectTypeOf = chain as typeof vitestExpectTypeOf;

/**
 * Runtime stand-in for `bench` on Bun and Deno: a `describe("<name> benchmarks")` block registers
 * nothing there. `npm run bench` measures the benchmarks with vitest.
 */
export const bench = chain as Bench;
