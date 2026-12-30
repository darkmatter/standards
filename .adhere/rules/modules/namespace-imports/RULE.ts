import { existsSync, realpathSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { defineRule } from "@drkmttr/adhere";

/**
 * `getOrElse(await findOne(ownerId), () => create(ownerId))` does not say what
 * is found or created, or what the fallback is for.
 * `Option.getOrElse(await User.findOne(ownerId), () => User.create(ownerId))`
 * does. Two modules can also each have a `map` or a `create` without either
 * being renamed at the import. Effect's modules are written to be used this
 * way.
 *
 * This is a judgment about the file that imports: whether its code would be
 * clearer with the module under one name. It holds for any module: Effect's,
 * another package's, or our own. The module exports its functions as usual,
 * with `export function`, and is imported whole, as `import * as User`. A
 * package that already exports a name for each of its modules is imported by
 * those, as `import { Array, Option } from "effect"`.
 */

/** The module each `import`, `export … from`, and `import()` in the code names. */
const specifiersIn = (code: string): ReadonlyArray<string> => [
  ...new Set(
    [...code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)].map(([, name = ""]) => name),
  ),
];

/** The package a bare import is of: `@acme/cache` for `@acme/cache/keys`, `effect` for `effect/Option`. */
const packageOf = (specifier: string): string =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

/** The nearest `node_modules/<name>` at or above a directory, as the file's own imports find it. */
const installed = (name: string, from: string): string | undefined => {
  const candidate = join(from, "node_modules", name);
  if (existsSync(candidate)) return candidate;
  return dirname(from) === from ? undefined : installed(name, dirname(from));
};

/**
 * Where a module is: its path from the working directory when it is in this
 * repository, as a relative import is and a workspace package is, whose
 * `node_modules` entry links to its directory; `node_modules` when it is an
 * installed package; `builtin` for the runtime's own; and `unresolved` for
 * what is neither installed nor relative, such as an alias.
 */
const locate = (specifier: string, file: string): string => {
  const root = process.cwd();
  if (specifier.startsWith(".")) return relative(root, resolve(dirname(file), specifier));
  const name = packageOf(specifier);
  if (name.startsWith("node:") || name.startsWith("bun:") || builtinModules.includes(name)) {
    return "builtin";
  }
  const found = installed(name, dirname(file));
  if (found === undefined) return "unresolved";
  const real = realpathSync(found);
  return real.includes(`${sep}node_modules${sep}`) ? "node_modules" : relative(root, real);
};

export default defineRule({
  description:
    "A function whose name does not say what it acts on, such as `map`, `create`, or `get`, should be called through a name for its module, as `Option.map`, `User.create`, or `Cache.get`, and should not be imported by its own name; a name that says it, such as `parseOrder`, is imported as it is. `imports` says where each imported module is: a path in this repository, or `node_modules` for an installed package.",
  include: { names: ["*.ts", "*.tsx", "*.mts", "*.cts", "*.js", "*.jsx"] },
  excludeIf: [
    "an import of a type, a class, a component, or a constant, rather than a function",
  ],
  should: `
import { Array, Option } from "effect";
import * as User from "./models/User";

const admins = Array.filter(users, User.isAdmin);
const owner = Option.getOrElse(await User.findOne(ownerId), () => User.create(ownerId));
`,
  shouldNot: `
import { filter } from "effect/Array";
import { getOrElse } from "effect/Option";
import { create, findOne, isAdmin } from "./models/User";

const admins = filter(users, isAdmin);
const owner = getOrElse(await findOne(ownerId), () => create(ownerId));
`,
  appendState: (_state, file) => ({
    imports: Object.fromEntries(
      specifiersIn(file.contents).map((specifier) => [specifier, locate(specifier, file.path)]),
    ),
  }),
});
