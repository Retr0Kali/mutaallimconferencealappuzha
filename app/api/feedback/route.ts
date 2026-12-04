import { NextResponse } from "next/server"; import { srv } from "@/lib/db";
const t = (v: any, n = 200) => String(v ?? "").trim().slice(0, n);
const rate = (v: any) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null; };
export async function POST(req: Request) {
  const b = await req.json().catch(() => null); if (!b) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  if (b.hp) return NextResponse.json({ ok: 1 });                       // honeypot: bots fill hidden field
  const db = srv();
  const { data: ev } = await db.from("event").select("feedback_open").eq("id", 1).single();
  if (!ev?.feedback_open) return NextResponse.json({ error: "അഭിപ്രായ ഫോം ഇപ്പോൾ തുറന്നിട്ടില്ല" }, { status: 403 });
  const overall = rate(b.overall); if (!overall) return NextResponse.json({ error: "റേറ്റിംഗ് നൽകുക" }, { status: 400 });
  const { data: progs } = await db.from("programmes").select("id"); const ids = new Set((progs ?? []).map((p: any) => p.id));
  const sr: Record<string, number> = {};
  for (const [k, v] of Object.entries(b.sessions ?? {})) { const n = rate(v); if (n && ids.has(Number(k))) sr[k] = n; }
  const name = t(b.name, 100), institution = t(b.institution, 200), mobile = t(b.mobile, 10);
  if (!name || !institution || !/^[6-9]\d{9}$/.test(mobile)) return NextResponse.json({ error: "പേര്, സ്ഥാപനം, ഫോൺ നമ്പർ എന്നിവ ശരിയായി നൽകുക" }, { status: 400 });
  const { error } = await db.from("feedback").insert({ name, institution, mobile, overall, arrangements: rate(b.arrangements), session_ratings: sr, comments: t(b.comments, 1000) || null });
  if (error) { if (error.code !== "23505") console.error("feedback db error:", error.code, error.message);
    return NextResponse.json({ error: error.code === "23505" ? "ഈ നമ്പർ ഉപയോഗിച്ച് ഇതിനകം അഭിപ്രായം നൽകിയിട്ടുണ്ട്" : "സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല" }, { status: error.code === "23505" ? 409 : 500 }); }
  return NextResponse.json({ ok: 1 });
}
