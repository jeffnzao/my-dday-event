const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.join(__dirname, "..");
require.extensions[".ts"] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, filename);
};
const { parseCampaign, campaignIsCurrent, emptyCampaign, validDestination } = require("../lib/cms/campaigns.ts");
const valid = {
  ...emptyCampaign, title: "Offre", description: "Notre offre", buttonLabel: "Découvrir",
  destination: "/collection", enabled: true,
};
assert.ok(parseCampaign(valid, true));
for (const destination of ["//evil.example", "/\\evil.example", "javascript:alert(1)", "https://user:pass@example.com", "http://example.com", ""]) {
  assert.equal(parseCampaign({ ...valid, destination }, true), null, destination);
}
assert.ok(validDestination("https://example.com/campagne"));
assert.equal(parseCampaign({ ...valid, title: " " }, true), null);
assert.equal(parseCampaign({ ...valid, description: "" }, true), null);
assert.equal(parseCampaign({ ...valid, format: "visual" }, true), null);
assert.equal(parseCampaign({ ...valid, frequencyDays: 0 }, true), null);
assert.equal(parseCampaign({ ...valid, delaySeconds: 301 }, true), null);
assert.equal(parseCampaign({ ...valid, startsAt: "2026-12-10T00:00:00Z", endsAt: "2026-12-09T00:00:00Z" }, true), null);
assert.ok(parseCampaign(emptyCampaign, false));
const time = Date.parse("2026-12-09T12:00:00Z");
assert.equal(campaignIsCurrent({ ...valid, enabled: false }, time), false);
assert.equal(campaignIsCurrent({ ...valid, startsAt: "2026-12-10T00:00:00Z" }, time), false);
assert.equal(campaignIsCurrent({ ...valid, endsAt: "2026-12-09T12:00:00Z" }, time), false);
assert.equal(campaignIsCurrent({ ...valid, startsAt: "2026-12-09T12:00:00Z" }, time), true);

const migration = fs.readFileSync(path.join(root, "supabase/migrations/202612090001_marketing_campaigns.sql"), "utf8").toLowerCase();
assert.match(migration, /enable row level security/);
assert.match(migration, /revoke all on public\.marketing_campaigns from anon, authenticated/);
assert.doesNotMatch(migration, /grant select \([^)]*draft_content/);
assert.match(migration, /published_content is not null/);
assert.match(migration, /starts_at <= now\(\)/);
assert.match(migration, /ends_at > now\(\)/);
assert.match(migration, /references public\.media_assets\(id\) on delete restrict/);
const mediaDelete = fs.readFileSync(path.join(root, "app/api/admin/media-library/[id]/route.ts"), "utf8");
assert.match(mediaDelete, /error\.code === "23503" \|\| error\.code === "23001"/);

let session;
let saved;
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === "@/lib/supabase/owner") return { getOwnerSession: async () => session };
  if (request === "@/lib/cms/campaigns") return require("../lib/cms/campaigns.ts");
  return originalLoad.call(this, request, parent, isMain);
};
const route = require("../app/api/admin/campaigns/route.ts");
Module._load = originalLoad;

function request(body, origin = "http://localhost:3000") {
  return {
    headers: new Headers({ origin }),
    nextUrl: new URL("http://localhost:3000/api/admin/campaigns"),
    json: async () => body,
  };
}
function client() {
  return {
    from(table) {
      assert.equal(table, "marketing_campaigns");
      return {
        insert(update) { saved = update; return this; },
        update(update) { saved = update; return this; },
        eq() { return this; },
        select() { return this; },
        async maybeSingle() { return { data: { id: "12345678-1234-1234-1234-123456789abc", ...saved }, error: null }; },
      };
    },
  };
}
async function main() {
  session = { supabase: {}, authenticated: false, owner: false, adminClient: null, error: null };
  assert.equal((await route.POST(request({}))).status, 401);
  session = { ...session, authenticated: true };
  assert.equal((await route.POST(request({}))).status, 403);
  session = { ...session, owner: true, adminClient: client() };
  assert.equal((await route.POST(request({ action: "publish", id: null, content: valid }, "https://evil.example"))).status, 403);
  assert.equal((await route.POST(request({ action: "publish", id: null, content: { ...valid, destination: "//evil.example" } }))).status, 400);
  assert.equal((await route.POST(request({ action: "save", id: null, content: valid }))).status, 200);
  assert.equal(saved.published_content, undefined);
  assert.equal((await route.POST(request({ action: "publish", id: null, content: valid }))).status, 200);
  assert.deepEqual(saved.published_content, valid);
  assert.equal(saved.enabled, true);
  assert.equal((await route.POST(request({ action: "disable", id: "12345678-1234-1234-1234-123456789abc" }))).status, 200);
  assert.equal(saved.enabled, false);
  console.log("Campagnes : validation, dates, brouillon/publication, désactivation, protections et refus 401/403 vérifiés avec clients simulés.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
