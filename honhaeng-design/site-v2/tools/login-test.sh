#!/bin/sh
# 임시 DB를 만들고 로그인 시나리오를 묶음으로 나눠 함께 돌린 뒤 치운다
set -e
export LC_ALL=C HH_PG=$(mktemp -d /tmp/hhpg.XXXX)
T=$(cd "$(dirname "$0")" && pwd); B=$T/../../../honhaeng-backend
initdb -D "$HH_PG/data" -U postgres -A trust -E UTF8 >/dev/null
trap 'pg_ctl -D "$HH_PG/data" -m immediate stop >/dev/null; rm -r "$HH_PG"' EXIT
pg_ctl -D "$HH_PG/data" -o "-p 55432 -k $HH_PG -c listen_addresses=''" -l "$HH_PG/log" -w start >/dev/null
Q="psql -q -h $HH_PG -p 55432 -U postgres -v ON_ERROR_STOP=1"
$Q -c 'create database hh'
$Q -d hh <<'S'
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
S
for f in 001_tables 002_decisions 008_login; do $Q -d hh -f "$B/$f.sql"; done
bad=0; pids=
for g in ${1:-1,3,14 5,2 6,7,4 8,16 9,10,11 19,20 12,15 13,17,18}; do node "$T/login-test.js" $g > "$HH_PG/$g.txt" 2>&1 & pids="$pids $!"; done
for p in $pids; do wait $p || bad=1; done
cat "$HH_PG"/*.txt | grep -v '걸림 0' || true
exit $bad
