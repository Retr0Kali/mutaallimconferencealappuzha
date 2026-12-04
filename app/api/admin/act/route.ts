import { NextResponse } from "next/server"; import { srv, requireAdmin } from "@/lib/db"; import { randomBytes } from "crypto"; import { QUAL } from "@/lib/options";
const J = (o: any, s = 200) => NextResponse.json(o, { status: s });
const PF = ["full_name","mobile","whatsapp","division","sector","unit","institution","qualification"];
const pick = (o: any, k: string[]) => Object.fromEntries(k.filter(x => x in o).map(x => [x, o[x]]));
export async function POST(req: Request) {
  if (!(await requireAdmin())) return J({ error: "Unauthorized" }, 401);
  const db = srv();
  if ((req.headers.get("content-type") || "").includes("multipart")) {
    const fd = await req.formData(); const f = fd.get("file") as File | null; const pid = Number(fd.get("programme_id") || 0);
    if (!f || !f.type.startsWith("image/") || f.size > 4e6) return J({ error: "Image under 4MB only" }, 400);
    const name = `${Date.now()}-${f.name.replace(/[^\w.-]/g, "_")}`;
    const up = await db.storage.from("posters").upload(name, Buffer.from(await f.arrayBuffer()), { contentType: f.type });
    if (up.error) return J({ error: up.error.message }, 500);
    if (pid) {
      const url = db.storage.from("posters").getPublicUrl(name).data.publicUrl;
      const { data: old } = await db.from("programmes").select("image_url").eq("id", pid).single();
      const r = await db.from("programmes").update({ image_url: url }).eq("id", pid);
      if (!r.error && old?.image_url) await db.storage.from("posters").remove([decodeURIComponent(old.image_url.split("/").pop()!)]);
      return r.error ? J({ error: r.error.message }, 500) : J({ ok: 1 });
    }
    const { data: last } = await db.from("posters").select("sort").order("sort", { ascending: false }).limit(1);
    const { error } = await db.from("posters").insert({ url: db.storage.from("posters").getPublicUrl(name).data.publicUrl, sort: (last?.[0]?.sort ?? 0) + 1 });
    return error ? J({ error: error.message }, 500) : J({ ok: 1 });
  }
  const b = await req.json(); let r: any;
  if (b.a === "p.add") {
    const t = (v: any, n = 200) => String(v ?? "").trim().slice(0, n); const m = /^[6-9]\d{9}$/;
    const d: any = { full_name: t(b.d?.full_name, 100), mobile: t(b.d?.mobile, 10) || null, whatsapp: t(b.d?.whatsapp, 10) || null, division: t(b.d?.division, 80), sector: t(b.d?.sector, 80), unit: t(b.d?.unit, 80), institution: t(b.d?.institution, 200), qualification: t(b.d?.qualification, 40) };
    if (!d.full_name || !d.division || !d.unit || !d.institution || !QUAL.includes(d.qualification)) return J({ error: "Fill all required fields" }, 400);
    for (const k of ["mobile", "whatsapp"]) if (d[k] && !m.test(d[k])) return J({ error: "Invalid " + k + " number" }, 400);
    const reg_id = "SSF-AL-" + randomBytes(4).toString("hex").toUpperCase();
    const { error } = await db.from("participants").insert({ ...d, reg_id, ...(b.d?.checkin ? { checked_in_at: new Date().toISOString() } : {}) });
    if (error) return J({ error: error.code === "23505" ? "This mobile number is already registered" : error.message }, error.code === "23505" ? 409 : 500);
    return J({ ok: 1, reg_id });
  }
  switch (b.a) {
    case "p.update": { const d: any = pick(b.d, PF);
      for (const k of ["mobile", "whatsapp"]) { if (d[k] === "") d[k] = null; else if (d[k] != null && !/^[6-9]\d{9}$/.test(String(d[k]))) return J({ error: "Invalid " + k }, 400); }
      r = await db.from("participants").update(d).eq("id", b.id); break; }
    case "fb.delete": r = await db.from("feedback").delete().eq("id", b.id); break;
    case "p.checkin": r = await db.from("participants").update({ checked_in_at: b.undo ? null : new Date().toISOString() }).eq("id", b.id); break;
    case "p.delete": r = await db.from("participants").delete().eq("id", b.id); break;
    case "event": r = await db.from("event").update(pick(b.d, ["title","subtitle","tagline","starts_at","venue","feedback_open"])).eq("id", 1); break;
    case "c.save": if (!["benefits","programmes"].includes(b.t)) return J({ error: "bad" }, 400);
      r = b.id ? await db.from(b.t).update(pick(b.d, ["icon","title","body","sort","speaker","topic"])).eq("id", b.id) : await db.from(b.t).insert(pick(b.d, ["icon","title","body","sort","speaker","topic"])); break;
    case "c.delete": if (!["benefits","programmes"].includes(b.t)) return J({ error: "bad" }, 400); r = await db.from(b.t).delete().eq("id", b.id); break;
    case "poster.delete": { const { data: p } = await db.from("posters").select("url").eq("id", b.id).single();
      if (p) await db.storage.from("posters").remove([decodeURIComponent(p.url.split("/").pop()!)]); r = await db.from("posters").delete().eq("id", b.id); break; }
    case "poster.order": for (let i = 0; i < b.ids.length; i++) await db.from("posters").update({ sort: i }).eq("id", b.ids[i]); r = {}; break;
    default: return J({ error: "bad action" }, 400);
  }
  return r.error ? J({ error: r.error.message }, 500) : J({ ok: 1 });
}
