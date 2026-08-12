const { match, matchList } = require("../dist/index.js");

const cases = [
  ["a/**/b", "a/b", true],
  ["a/**/b", "a/x/y/b", true],
  ["a/**/b", "a/x/c", false],
  ["*.{js,ts}", "index.ts", true],
  ["*.{js,ts}", "index.md", false],
  ["src/**/*.{js,ts}", "src/deep/nested/file.js", true],
  ["!*.log", "debug.log", true], // test() ignores negation prefix, tests underlying "*.log"
  ["**/*.js", ".hidden.js", false], // dot:false default -> pattern segment "*.js" doesn't start with "." so it won't match a dotfile
  ["**/*.js", ".hidden.js", true, { dot: true }], // dot:true lifts the restriction
  [".env*", ".env.local", true], // literal leading "." in the pattern segment itself always allows dotfile matches
  ["[a-c]*.txt", "b-file.txt", true],
  ["[a-c]*.txt", "d-file.txt", false],
  ["Foo.TXT", "foo.txt", false],
  ["Foo.TXT", "foo.txt", true, { caseSensitive: false }],
];

console.log("=== match() tricky cases ===");
for (const [pattern, path, expected, options] of cases) {
  const actual = match(pattern, path, options);
  const ok = actual === expected ? "OK" : "MISMATCH";
  console.log(`${ok}  match(${JSON.stringify(pattern)}, ${JSON.stringify(path)}${options ? ", " + JSON.stringify(options) : ""}) = ${actual} (expected ${expected})`);
}

console.log("\n=== matchList() gitignore-style negation order ===");
const patterns = ["*.log", "!important.log"];
const paths = ["debug.log", "important.log", "notes.txt"];
console.log("patterns:", patterns);
console.log("paths   :", paths);
console.log("result  :", matchList(patterns, paths));
