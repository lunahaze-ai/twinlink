import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const migration = (name) => fs.readFileSync(new URL(`../supabase/migrations/${name}.sql`, import.meta.url), "utf8");

test("project work accepts valid applications only while the role is published", async () => {
  const db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create table applications(id uuid default gen_random_uuid());create table profiles(id uuid primary key,role text);insert into profiles values('11111111-1111-4111-8111-111111111111','admin');create function is_admin() returns boolean language sql stable as $$select false$$;create table jobs(id uuid primary key default gen_random_uuid(),title text not null,slug text not null unique,description text not null,employment_type text,status text not null,created_by uuid not null,application_deadline date);create table notifications(id uuid default gen_random_uuid(),user_id uuid,title text,body text,href text);grant usage on schema public to anon,authenticated;`);
  for (const name of ["0014_guest_applications", "0015_application_contact_fields", "0018_project_work", "0018_project_work"]) await db.exec(migration(name));
  const anon = async (sql, values) => { await db.exec("set role anon"); try { return await db.query(sql, values); } finally { await db.exec("reset role"); } };
  const open = async (slug = "ai-training") => (await anon("select project_work_open($1) o", [slug])).rows[0].o;
  const apply = (n, country, details = "English, two years, ten hours", phone = "+65 5550 0100") => anon("select submit_project_application('ai-training',$1,$2,$3,$4,$5,$6,$7,$8)", [`Person ${n}`, `p${n}@example.com`, phone, "1 Example Street\nExample City 00000", country, "", "https://example.com/resume", details]);

  const roles = (await db.query("select slug from jobs where status='published' and is_project_work order by slug")).rows.map((row) => row.slug);
  const pages = fs.readdirSync(new URL("../src/content/reference/", import.meta.url)).filter((file) => file.startsWith("careers__") && !file.includes("independent-work"));
  assert.deepEqual(roles, pages.map((file) => file.slice(9, -5)).sort());
  assert.equal(await open(), true);
  await db.exec("update jobs set status='paused' where slug='ai-training';update jobs set status='draft' where slug='data-entry'");
  await db.exec(migration("0018_project_work"));
  assert.equal(await open("data-entry"), true);
  assert.equal(await open(), false);
  await assert.rejects(apply(1, "SG"), /not open/);

  await db.exec("update jobs set status='published' where slug='ai-training';update jobs set status='closed' where slug='data-entry'");
  for (const [n, country] of [[1, "SG"], [2, "SG"], [3, "SG"], [4, "KE"], [5, "BR"]]) await apply(n, country);
  await apply(1, "SG");
  await assert.rejects(apply(6, "sg"), /Invalid/);
  await assert.rejects(apply(6, "SG", "short"), /Invalid/);
  await assert.rejects(apply(6, "SG", undefined, "call me"), /Invalid/);
  assert.equal((await db.query("select address from guest_applications where email='p1@example.com'")).rows[0].address, "1 Example Street\nExample City 00000");
  assert.equal((await db.query("select count(*)::int n from guest_applications")).rows[0].n, 5);
  assert.equal(await open("data-entry"), false);
  await assert.rejects(anon("select * from guest_applications"), /permission denied/);
  assert.equal((await db.query("select count(*)::int n from notifications")).rows[0].n, 5);
});
