import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

/* Runs the real migration in a real Postgres, with a stand-in for Supabase's auth schema. */
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const an = (n: number) => `00000000-0000-4000-9000-00000000000${n}`;
const inv = (n: number) => `00000000-0000-4000-a000-00000000000${n}`;
let db: PGlite;

const as = <T = Record<string, unknown>>(user: string | null, sql: string) =>
  db.transaction(async (tx) => {
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}; set local "request.jwt.claim.sub" = '${user ?? ''}';`);
    return tx.query<T>(sql);
  });
const addAnalysis = (id: string, extra = '', vals = '') => `insert into analyses (id, kind, sha256, classification, data, created_at${extra}) values ('${id}', 'image', '${'a'.repeat(64)}', 'inconclusive', '{}', now()${vals})`;
const addCase = (id: string) => `insert into investigations (id, ref, title, status, priority, data, created_at, updated_at) values ('${id}', 'INV-1', 'Case', 'open', 'low', '{}', now(), now())`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');`);
  await db.exec(readFileSync('supabase/migrations/20261228000000_truthlens.sql', 'utf8'));
  await as(A, addAnalysis(an(1)));
  await as(A, addCase(inv(1)));
  await as(B, addAnalysis(an(2)));
}, 60_000);

describe('row level security', () => {
  it('shows each person only their own rows', async () => {
    expect((await as(A, 'select id from analyses')).rows).toEqual([{ id: an(1) }]);
    expect((await as(B, 'select id from analyses')).rows).toEqual([{ id: an(2) }]);
    expect((await as(B, 'select id from investigations')).rows).toEqual([]);
  });
  it('blocks visitors who are not signed in', async () => {
    await expect(as(null, 'select * from analyses')).rejects.toThrow(/permission denied/);
    await expect(as(null, addAnalysis(an(3)))).rejects.toThrow(/permission denied/);
  });
  it('blocks writing, changing or deleting as someone else', async () => {
    await expect(as(B, addAnalysis(an(4), ', user_id', `, '${A}'`))).rejects.toThrow(/row-level security/);
    expect((await as(B, `update analyses set kind = 'audio' where id = '${an(1)}'`)).affectedRows).toBe(0);
    expect((await as(B, `delete from analyses where id = '${an(1)}'`)).affectedRows).toBe(0);
    await expect(as(B, `update analyses set user_id = '${A}' where id = '${an(2)}'`)).rejects.toThrow(/row-level security/);
  });
});

describe('relationships', () => {
  it('links a case only to analyses with the same owner', async () => {
    await as(A, `insert into investigation_analyses (investigation_id, analysis_id) values ('${inv(1)}', '${an(1)}')`);
    await expect(as(A, `insert into investigation_analyses (investigation_id, analysis_id) values ('${inv(1)}', '${an(2)}')`)).rejects.toThrow(/foreign key/);
    await expect(as(B, `insert into investigation_analyses (investigation_id, analysis_id) values ('${inv(1)}', '${an(2)}')`)).rejects.toThrow(/foreign key/);
  });
  it('cleans up links and whole accounts', async () => {
    await as(A, `delete from analyses where id = '${an(1)}'`);
    expect((await db.query('select * from investigation_analyses')).rows).toEqual([]);
    await db.exec(`delete from auth.users where id = '${A}'`);
    expect((await db.query('select * from investigations')).rows).toEqual([]);
  });
  it('rejects malformed values', async () => {
    await expect(as(B, addAnalysis(an(5)).replace("'image'", "'exe'"))).rejects.toThrow(/check constraint/);
    await expect(as(B, addAnalysis(an(5)).replace('a'.repeat(64), 'nope'))).rejects.toThrow(/check constraint/);
  });
});
