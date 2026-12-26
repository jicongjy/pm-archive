// 바뀐 장소 매일 받기의 Supabase Edge Function 판. ../../sync_places.py와 같은 일을 한다.
// 필요한 값: PUBLIC_DATA(공공데이터 키), SYNC_SECRET(부를 때 확인하는 암호). Supabase 주소와 비밀 키는 자동으로 들어온다.
// 누구나 부를 수 없게 SYNC_SECRET을 직접 확인하므로, 대시보드의 "Verify JWT"는 끈다.

declare const Deno: any;
declare const EdgeRuntime: any;

const KTO = "https://apis.data.go.kr/B551011/KorService2/";
const PAGE = 200;
const BATCH = 500;
const MAX_DAYS = 31;
const BUDGET_MS = 120_000; // 무료 요금제는 150초에 끊긴다
const DAY_MS = 86_400_000;
const PHONE = /\(?\b0\d{1,2}\)?[-.\s]\d{3,4}[-.\s]\d{4}\b|\b1\d{3}-\d{4}\b/g;
const MAIL = /[\p{L}\p{N}_.+-]+@[\p{L}\p{N}_-]+\.[\p{L}\p{N}_.]+/gu;
const DETAIL_FIELDS: Record<string, string[]> = {
  hours_text: ["usetime", "usetimeculture", "opentimefood", "opentime", "usetimeleports", "playtime"],
  closed_text: ["restdate", "restdateculture", "restdatefood", "restdateshopping", "restdateleports"],
  parking_text: ["parking", "parkingculture", "parkingfood", "parkingshopping", "parkingleports", "parkinglodging"],
  fee_text: ["usefee", "usefeeleports", "usetimefestival"],
  menu_text: ["firstmenu"],
  menus_text: ["treatmenu"],
  takeout_text: ["packing"],
};

class Failed extends Error {}

const text = (value?: string) => (value || "").replace(PHONE, "").trim() || null;
const num = (value?: string) => Number(value) || null;

function day(value?: string) {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(value || "");
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  const date = new Date(iso + "T00:00:00Z");
  return !isNaN(+date) && date.toISOString().startsWith(iso) ? iso : null;
}

export function basicRow(item: any, stamp: string) {
  return {
    id: item.contentid,
    region_code: item.lDongRegnCd || null,
    signgu_code: item.lDongSignguCd || null,
    type_id: item.contenttypeid || null,
    name: text(item.title),
    address: text(`${item.addr1 ?? ""} ${item.addr2 ?? ""}`.trim()),
    lat: num(item.mapy),
    lng: num(item.mapx),
    photo_url: item.firstimage || null,
    photo_license: item.cpyrhtDivCd || null,
    source_modified: day(item.modifiedtime),
    fetched_at: stamp,
  };
}

export function detailRow(raw: any) {
  const clean = (value?: string) =>
    (value || "").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(PHONE, "").replace(MAIL, "").trim();
  return Object.fromEntries(Object.entries(DETAIL_FIELDS).map(([column, names]) =>
    [column, names.map((n) => clean(raw[n])).filter(Boolean).join(" / ") || null]));
}

async function kto(operation: string, params: Record<string, string | number>) {
  const key = Deno.env.get("PUBLIC_DATA") || "";
  const encoded = key.includes("%") ? key : encodeURIComponent(key);
  const query = new URLSearchParams({ MobileOS: "ETC", MobileApp: "honhaeng", _type: "json", ...params } as any);
  try {
    const res = await fetch(`${KTO}${operation}?serviceKey=${encoded}&${query}`, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Failed();
    const body = (await res.json()).response.body;
    return { items: body.items ? body.items.item as any[] : [], total: Number(body.totalCount ?? 0) };
  } catch (error) { // 오류 글에 주소(키 포함)가 섞이지 않게 종류만 알린다
    throw new Failed(`공공데이터 ${operation} 실패: ${(error as Error).name}`);
  }
}

function secretKey() {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  return (keys && JSON.parse(keys).default) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

async function db(method: string, path: string, data?: unknown, prefer = "return=minimal") {
  const key = secretKey();
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json", Prefer: prefer };
  if (!key.startsWith("sb_")) headers.Authorization = "Bearer " + key;
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/${path}`, {
    method, headers, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(60_000),
  });
  const body = await res.text();
  if (!res.ok) throw new Failed(`DB ${method} 실패: HTTP ${res.status} ${body.slice(0, 300)}`);
  return body ? JSON.parse(body) : [];
}

const chunks = <T>(values: T[], size: number) =>
  Array.from({ length: Math.ceil(values.length / size) }, (_, i) => values.slice(i * size, (i + 1) * size));

const kstDay = (time: number) => Math.floor((time + 9 * 3_600_000) / DAY_MS);

/** 지난 성공일의 하루 전부터 다시 본다. 늦게 올라온 수정도 잡기 위해서다. */
async function startDay() {
  const note = encodeURIComponent("in.(기본,매일)").replace(/%28/g, "(").replace(/%29/g, ")").replace(/%2C/g, ",");
  const rows = await db("GET", `sync_log?select=ran_at&ok=eq.true&note=${note}&order=ran_at.desc&limit=1`, undefined, "");
  if (!rows.length) throw new Failed("받은 기록이 없어요. load_places.py를 먼저 실행하세요");
  return kstDay(Date.parse(rows[0].ran_at)) - 1;
}

async function changedItems(first: number, today: number) {
  if (today - first >= MAX_DAYS) throw new Failed(`${MAX_DAYS}일 넘게 비었어요. load_places.py로 전체를 다시 받으세요`);
  const found = new Map<string, any>();
  for (let d = first; d <= today; d++) {
    const modifiedtime = new Date(d * DAY_MS).toISOString().slice(0, 10).replaceAll("-", "");
    for (let page = 1, got = 0; ; page++) {
      const { items, total } = await kto("areaBasedSyncList2", { modifiedtime, numOfRows: PAGE, pageNo: page });
      for (const item of items) found.set(item.contentid, item); // 뒤 날짜의 상태가 이긴다
      got += items.length;
      if (!items.length || got >= total) break;
    }
  }
  return [...found.values()];
}

/** 상세 정보를 이미 가진 장소만 다시 받는다. 시간이 모자라면 남은 수를 센다. */
async function refreshDetails(rows: any[], deadline: number) {
  const types = new Map(rows.map((r) => [r.id, r.type_id]));
  let done = 0, failed = 0, left = 0;
  for (const ids of chunks([...types.keys()], 100)) {
    const had = await db("GET", `places?select=id&detail_fetched_at=not.is.null&id=in.(${ids.join(",")})`, undefined, "");
    for (const place of had) {
      if (Date.now() > deadline) { left++; continue; }
      try {
        const { items } = await kto("detailIntro2", { contentId: place.id, contentTypeId: types.get(place.id) });
        await db("PATCH", `places?id=eq.${place.id}`,
          { ...detailRow(items[0] ?? {}), detail_fetched_at: new Date().toISOString() });
        done++;
      } catch { failed++; }
    }
  }
  return { done, failed, left };
}

export async function sync(dryRun = false) {
  const deadline = Date.now() + BUDGET_MS;
  const today = kstDay(Date.now());
  const first = await startDay();
  const found = await changedItems(first, today);
  const stamp = new Date().toISOString();
  const gone = found.filter((i) => i.showflag === "0").map((i) => i.contentid);
  const shown = found.filter((i) => i.showflag !== "0")
    .map((i) => ({ ...basicRow(i, stamp), source_visible: true })).filter((r) => r.name);
  if (dryRun) return { shown: shown.length, gone: gone.length };
  for (const part of chunks(shown, BATCH)) {
    await db("POST", "places?on_conflict=id", part, "return=minimal,resolution=merge-duplicates");
  }
  for (const ids of chunks(gone, 100)) { // 우리에게 있는 곳만 끈다. 없는 곳은 만들지 않는다
    await db("PATCH", `places?id=in.(${ids.join(",")})`, { source_visible: false, fetched_at: stamp });
  }
  const detail = await refreshDetails(shown, deadline);
  await db("POST", "sync_log", [{ changed: shown.length + gone.length, ok: true, note: "매일" }]);
  return { shown: shown.length, gone: gone.length, ...detail };
}

export async function run() {
  try {
    console.log(JSON.stringify(await sync()));
  } catch (error) {
    const message = error instanceof Failed ? error.message : (error as Error).name;
    console.error(message);
    await db("POST", "sync_log", [{ changed: 0, ok: false, note: message.slice(0, 200) }]).catch(() => {});
  }
}

/** 응답 시간으로 암호를 맞혀 보지 못하게, 요약값을 끝까지 비교한다. */
async function same(a: string, b: string) {
  const [x, y] = await Promise.all([a, b].map(async (v) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)))));
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
}

export async function handler(req: Request) {
  const secret = Deno.env.get("SYNC_SECRET");
  if (!secret || !(await same(req.headers.get("x-sync-secret") ?? "", secret))) return new Response("unauthorized", { status: 401 });
  if (new URL(req.url).searchParams.has("dry")) { // 저장하지 않고 몇 곳이 바뀌었는지만 본다
    try {
      return Response.json(await sync(true));
    } catch (error) {
      return Response.json({ error: (error as Error).message }, { status: 500 });
    }
  }
  EdgeRuntime.waitUntil(run()); // 부른 쪽은 기다리지 않는다. 결과는 sync_log에 남는다
  return new Response("started", { status: 202 });
}

Deno.serve?.(handler);
