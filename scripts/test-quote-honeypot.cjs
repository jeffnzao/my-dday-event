const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  module._compile(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, filename);
};

const root = path.join(__dirname, "..");
const { honeypotIsEmpty } = require(path.join(root, "lib", "quotes", "validation.ts"));
const form = fs.readFileSync(path.join(root, "components", "forms", "QuotePage.tsx"), "utf8");
const route = fs.readFileSync(path.join(root, "app", "api", "quotes", "route.ts"), "utf8");

assert.equal(honeypotIsEmpty(undefined), true);
assert.equal(honeypotIsEmpty(""), true);
assert.equal(honeypotIsEmpty("   "), true);
assert.equal(honeypotIsEmpty("client@example.com"), false);
assert.equal(honeypotIsEmpty(0), false);
assert.equal(honeypotIsEmpty(null), false);
assert.match(form, /name="website_confirmation"/);
assert.match(form, /autoComplete="new-password"/);
assert.match(form, /data-lpignore="true"/);
assert.match(form, /website: websiteConfirmation/);
assert.doesNotMatch(form, /new FormData\(event\.currentTarget\)/);
assert.ok(route.indexOf('rpc("submit_quote"') < route.indexOf("sendQuoteNotifications("));

console.log("Honeypot vérifié : champ contrôlé côté formulaire, valeur non vide rejetée côté serveur, persistance avant notification.");
