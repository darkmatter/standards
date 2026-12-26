import { defineRule } from "@drkmttr/adhere";

type Entry = { readonly path_regex?: string } & Record<string, unknown>;
type Yaml = { readonly YAML: { readonly parse: (text: string) => unknown } };

const patternOf = (entry: Entry): string => entry.path_regex ?? ".*";

/** A path that a pattern matches, such as `secrets/x.sops.yaml` for `^secrets/.*\.sops\.(ya?ml|json)$`. */
const examplePath = (pattern: string): string =>
  pattern
    .replace(/[\^$]|\\b/g, "")
    .replace(/\.[*+]/g, "x")
    .replace(/\(([^()|]*)[^()]*\)/g, "$1")
    .replace(/\\(.)/g, "$1")
    .replace(/(.)\?/g, "$1");

/** An entry's settings without its pattern. The order of recipients does not matter to SOPS. */
const encryptionOf = ({ path_regex: _, ...settings }: Entry): string =>
  JSON.stringify(
    Object.entries(settings)
      .map(([name, value]) => [name, Array.isArray(value) ? value.toSorted() : value])
      .toSorted(),
  );

/** Why an entry could be deleted without a file being encrypted differently, if it could. */
const redundancyOf = (entry: Entry, index: number, entries: ReadonlyArray<Entry>) => {
  const path = examplePath(patternOf(entry));
  const matches = (other: Entry) => new RegExp(patternOf(other)).test(path);
  const earlier = entries.slice(0, index).find(matches);
  if (earlier) return `never used, because ${patternOf(earlier)} comes first and matches its files`;
  const next = entries.slice(index + 1).find(matches);
  return next && encryptionOf(next) === encryptionOf(entry)
    ? `the same as ${patternOf(next)}, which matches its files too`
    : undefined;
};

/** Comparing long lists of keys and trying patterns in order is work for code, so the hook does it. */
export default defineRule({
  description:
    "Every entry under `creation_rules` in a SOPS config must change how the files it matches are encrypted, and must never be added for files that another entry already matches with the same recipients and settings. `redundant` lists the entries of `code` that change nothing, each with the reason, and is empty when there are none.",
  details: `
SOPS encrypts a file by the first entry whose \`path_regex\` matches its path.
When an entry already covers a new file, the file needs no entry of its own. A
copy of the entry changes nothing, and it gives the list of recipients one more
place where a key can be forgotten when it is added or removed.

An entry is redundant in either of these cases:

- A later entry matches its files too, with the same recipients and settings. A
  catch-all such as \`.*\` or \`\\.sops\\.json$\` matches every file that a
  narrower pattern names.
- An earlier entry matches all of its files, so SOPS never reaches it.

These do not break the rule:

- An entry before a broader one that differs from it in any recipient, KMS key,
  or setting, such as \`encrypted_regex\`. It is an exception, and the
  difference is its reason to exist.
- Entries whose patterns match different files, such as one per environment or
  per host, when no entry covers them all.
- A key that is listed twice in one entry.
`,
  must: `
creation_rules:
  # Production adds the key that only the deployed service can use.
  - path_regex: secrets/production\\.sops\\.json$
    kms: *kms_production
    age: [*alice, *bob]
  - path_regex: \\.sops\\.json$
    age: [*alice, *bob]
`,
  never: `
creation_rules:
  - path_regex: secrets/billing\\.sops\\.json$
    age: [*alice, *bob]
  - path_regex: secrets/mailer\\.sops\\.json$
    age: [*alice, *bob]
  - path_regex: \\.sops\\.json$
    age: [*alice, *bob]
`,
  include: { names: [".sops.yaml"], content: ["creation_rules"] },
  appendState: (_state, file, Bun) => {
    const config = (Bun as Yaml).YAML.parse(file.contents) as {
      readonly creation_rules: Entry | ReadonlyArray<Entry>;
    };
    const entries = [config.creation_rules].flat();
    return {
      redundant: entries.flatMap((entry, index) => {
        const reason = redundancyOf(entry, index, entries);
        return reason ? [{ entry: patternOf(entry), reason }] : [];
      }),
    };
  },
});
