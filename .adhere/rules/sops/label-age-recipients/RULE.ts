import { defineRule } from "@drkmttr/adhere";

const RECIPIENT = /(?:&(\S+)\s+)?\b(age1[a-z0-9]{20,})/g;

/** The comment at the end of a line, or the lines of comment right above it. */
const commentOn = (lines: ReadonlyArray<string>, index: number): string => {
  const above = lines.slice(0, index);
  const start = above.findLastIndex((line) => !/^\s*#/.test(line)) + 1;
  return [...above.slice(start), lines[index]?.match(/\s#.*/)?.[0] ?? ""].join(" ").trim();
};

/** Each recipient's anchor and comments. A key that is written twice needs a label once. */
const labelsOf = (contents: string): Record<string, string> => {
  const lines = contents.split("\n");
  const labels: Record<string, string> = {};
  lines.forEach((line, index) => {
    if (/^\s*#/.test(line)) return;
    for (const [, anchor, key] of line.matchAll(RECIPIENT)) {
      if (key === undefined) continue;
      labels[key] ||= [anchor && `&${anchor}`, commentOn(lines, index)].filter(Boolean).join(" ");
    }
  });
  return labels;
};

/**
 * Finding the label beside each of forty keys is work for code. Whether a
 * label says whose the key is takes a reader, so that is the part left to Jev.
 */
export default defineRule({
  description:
    'Every age recipient in a SOPS config must carry a label that says which person, machine, service, or environment holds its private key, as a YAML anchor on the key or a comment beside it, and must never have no label or one that only numbers or describes the key. `labels` maps each recipient in `code` to its label, and to "" when it has none.',
  details: `
An age key looks like any other age key. Without a label, nobody can tell who
can read the secrets, which key to drop when a person leaves or a machine is
retired, or whether a key that a tool or an agent added belongs there at all.
Whoever adds a key knows whose it is, and that is the moment to write it down.

The usual form is a \`keys\` list at the top of the file, where each key has an
anchor, and creation rules that name the anchors.

- One recipient whose label is "" breaks the rule, even when every other
  recipient has a good one.
- An anchor such as \`&key1\`, \`&age_2\`, or \`&new_key\` does not say whose the
  key is, and breaks the rule. \`&alice_2\`, for a person's second key, is fine.
- A role is enough when one service or environment holds the key, such as
  \`&github_actions\`, \`&keyservice\`, \`&dev\`, or \`&prod_key\`. So is a host's
  name, or a person's user name.
- A file that a script generates is held to the same rule. The script writes
  the labels.

A recipient that is commented out, a placeholder, and a KMS key are out of
scope.
`,
  must: `
keys:
  - &alice age1q8zmf4w2l0xk7t5v3c9r6y4e8u2h7j5n3p0s6d9g4a2k7w5z8x3sfm0lq
  - &alice_laptop age1u5r9n2x7k4c8v6w3z0m5t8y2p7l4j9h6g3f0d5s8a2q7e4r9wnx3kc8v
  # Decrypts for anyone on the office network.
  - &keyservice age1w3h7p0n5x8c2z6v9m4k7l3j0g5f8d2s6a9q4r7t3y0u5e8w2zcx6vm9k
creation_rules:
  - path_regex: \\.sops\\.json$
    age:
      - *alice
      - *alice_laptop
      - *keyservice
`,
  never: `
creation_rules:
  - path_regex: \\.sops\\.json$
    age:
      - age1q8zmf4w2l0xk7t5v3c9r6y4e8u2h7j5n3p0s6d9g4a2k7w5z8x3sfm0lq
      - age1u5r9n2x7k4c8v6w3z0m5t8y2p7l4j9h6g3f0d5s8a2q7e4r9wnx3kc8v
      - age1w3h7p0n5x8c2z6v9m4k7l3j0g5f8d2s6a9q4r7t3y0u5e8w2zcx6vm9k
`,
  include: { names: [".sops.yaml"], content: ["\\bage1[a-z0-9]{20,}"] },
  // In trials, good labels scored 0.22 at most and `&key1` 0.54 at least.
  threshold: 0.4,
  appendState: (_state, file) => ({ labels: labelsOf(file.contents) }),
});
