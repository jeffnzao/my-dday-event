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
const migration = fs.readFileSync(
  path.join(root, "supabase", "migrations", "202611170001_initial_schema.sql"),
  "utf8",
).toLowerCase();
const quoteRoute = fs.readFileSync(path.join(root, "app", "api", "quotes", "route.ts"), "utf8");
const serviceClient = fs.readFileSync(path.join(root, "lib", "supabase", "service.ts"), "utf8");
const emailMigration = fs.readFileSync(path.join(root, "supabase", "migrations", "202612010001_quote_email_notifications.sql"), "utf8").toLowerCase();
const emailService = fs.readFileSync(path.join(root, "lib", "email", "quotes.ts"), "utf8");
const ownerRequests = fs.readFileSync(path.join(root, "app", "api", "admin", "requests", "route.ts"), "utf8");
const emailConfigurationRoute = fs.readFileSync(path.join(root, "app", "api", "admin", "email", "route.ts"), "utf8");
const ownerCompatibilityMigration = fs.readFileSync(path.join(root, "supabase", "migrations", "202612010003_owner_media_compatibility.sql"), "utf8");
const mediaDeleteRoute = fs.readFileSync(path.join(root, "app", "api", "admin", "media-library", "[id]", "route.ts"), "utf8");
const mediaLibraryRoute = fs.readFileSync(path.join(root, "app", "api", "admin", "media-library", "route.ts"), "utf8");

for (const table of ["owner_users", "products", "requests", "request_items", "catalog_settings", "site_content", "quote_rate_limits"]) {
  assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security`), `${table} must enable RLS`);
}

for (const status of ["new", "reviewing", "quote_sent", "confirmed", "declined", "cancelled"]) {
  assert.ok(migration.includes(`'${status}'`), `Request status ${status} must be present in the database constraint.`);
}

assert.match(migration, /revoke all on function public\.submit_quote\(jsonb\) from public/);
assert.match(migration, /grant execute on function public\.submit_quote\(jsonb\) to service_role/);
assert.match(migration, /revoke all on function public\.consume_quote_rate_limit\(text, text\) from public/);
assert.match(migration, /grant execute on function public\.consume_quote_rate_limit\(text, text\) to service_role/);
assert.match(migration, /case when s\.display_prices_publicly and p\.pricing_status = 'confirmed' then p\.price else null end/);
assert.match(migration, /case when s\.display_prices_publicly and p\.pricing_status = 'confirmed' then variants\.value->'price' else 'null'::jsonb end/);
assert.match(migration, /revoke all on public\.owner_users, public\.requests, public\.request_items, public\.catalog_settings, public\.site_content, public\.quote_rate_limits from anon, authenticated/);
assert.match(migration, /revoke all on public\.products from anon, authenticated/);
assert.match(migration, /grant select \([\s\S]*?\) on public\.products to anon, authenticated/);
assert.doesNotMatch(migration, /grant select, insert, update, delete on public\.products to authenticated/);
assert.doesNotMatch(migration, /grant (?:select|insert|update|delete)(?:, (?:select|insert|update|delete))* on public\.(?:requests|request_items|site_content|catalog_settings) to (?:anon|authenticated)/);
assert.doesNotMatch(migration, /grant insert on public\.requests, public\.request_items to anon/);
assert.match(migration, /using \(\(select public\.is_owner\(\)\)\)/);
assert.match(migration, /on delete set null/);
assert.match(migration, /on delete cascade/);
assert.match(serviceClient, /process\.env\.SUPABASE_SERVICE_ROLE_KEY/);
assert.doesNotMatch(serviceClient, /NEXT_PUBLIC_SUPABASE_SERVICE/);
assert.match(fs.readFileSync(path.join(root, "lib", "supabase", "owner.ts"), "utf8"), /ownerIsAuthorized \? createSupabaseServiceClient\(\) : null/);
assert.match(quoteRoute, /requestOrigin !== trustedOrigin/);
assert.match(quoteRoute, /consume_quote_rate_limit/);
assert.match(quoteRoute, /submit_quote/);
assert.match(quoteRoute, /isText\(form\.first_name/);
assert.match(quoteRoute, /privacy_consent !== true/);
assert.match(quoteRoute, /quantity > 1000/);
assert.match(quoteRoute, /rawLimit = product\.pack_limit \?\? product\.max_quantity/);
assert.match(quoteRoute, /total > limit/);
assert.match(emailMigration, /alter table public\.request_email_notifications enable row level security/);
assert.match(emailMigration, /revoke all on public\.request_email_notifications from anon, authenticated/);
assert.match(emailService, /Idempotency-Key/);
assert.match(emailService, /myddayevent@gmail\.com/);
assert.match(emailService, /const sent = errorMessage === null && Boolean\(messageId\)/);
assert.match(emailService, /recipient_type: notification\.recipientType/);
assert.match(ownerRequests, /request_email_notifications/);
assert.match(emailConfigurationRoute, /if \(!configuration\.ready\)/);
assert.match(emailConfigurationRoute, /providerMessageId: body\.id/);
assert.match(emailConfigurationRoute, /getOwnerSession/);
assert.doesNotMatch(emailConfigurationRoute, /accepted: true,[\s\S]*without.*body\.id/i);
assert.match(ownerCompatibilityMigration, /owner_users_sync_app_role/);
assert.match(ownerCompatibilityMigration, /alter column byte_size drop not null/);
assert.match(ownerCompatibilityMigration, /visual_collection_gallery_cleanup/);
assert.match(mediaLibraryRoute, /from\("products"\)\.select\("id,image,gallery"\)/);
assert.match(mediaDeleteRoute, /public-media-assets/);
assert.match(mediaDeleteRoute, /productUses/);
assert.match(mediaDeleteRoute, /legacyLinks/);
assert.match(mediaDeleteRoute, /pageUses/);

const { ownerAccessFromSession } = require(path.join(root, "lib", "owner-access.ts"));
assert.equal(ownerAccessFromSession(200, { access: "unauthenticated", owner: false }), "unauthenticated");
assert.equal(ownerAccessFromSession(200, { owner: false }), "unauthenticated");
assert.equal(ownerAccessFromSession(200, { access: "owner", owner: false }), "unauthenticated");
assert.equal(ownerAccessFromSession(401, { access: "unauthenticated", owner: false }), "unauthenticated");
assert.equal(ownerAccessFromSession(403, { access: "forbidden", owner: false }), "unauthenticated");
assert.equal(ownerAccessFromSession(200, { access: "owner", owner: true }), "owner");
assert.equal(ownerAccessFromSession(503, { access: "owner", owner: true }), "unauthenticated");

const visualEditor = fs.readFileSync(path.join(root, "lib", "visual-editor.tsx"), "utf8");
const visualToolbar = fs.readFileSync(path.join(root, "components", "admin", "OwnerVisualToolbar.tsx"), "utf8");
const sessionRoute = fs.readFileSync(path.join(root, "app", "api", "admin", "session", "route.ts"), "utf8");
assert.match(visualEditor, /useState<OwnerAccessState>\("loading"\)/);
assert.match(visualEditor, /ownerAccessFromSession\(response\.status, payload\)/);
assert.match(visualEditor, /onAuthStateChange/);
assert.match(visualToolbar, /if \(access !== "owner"\) return null/);
assert.match(sessionRoute, /status: 401/);
assert.match(sessionRoute, /status: 403/);
assert.match(sessionRoute, /access: "owner", owner: true/);

function routeFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? routeFiles(fullPath) : entry.name === "route.ts" ? [fullPath] : [];
  });
}
for (const file of routeFiles(path.join(root, "app", "api", "admin"))) {
  if (file.endsWith(path.join("admin", "session", "route.ts"))) continue;
  const source = fs.readFileSync(file, "utf8");
  assert.match(source, /getOwnerSession/, `${path.relative(root, file)} must verify the owner session.`);
  assert.match(source, /status: 401/, `${path.relative(root, file)} must reject unauthenticated callers.`);
  assert.match(source, /status: 403/, `${path.relative(root, file)} must reject authenticated non-owners.`);
}

console.log("Contrôles statiques de sécurité réussis : accès propriétaire fail-closed, RLS, privilèges RPC, secret serveur, validation et limites.");
