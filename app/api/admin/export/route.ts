import { srv, requireAdmin } from "@/lib/db";
// /api/admin/export                -> all participants
// /api/admin/export?t=checkedin    -> only checked-in participants
// /api/admin/export?t=feedback     -> feedback responses
export async function GET(req: Request) {
  if (!(await requireAdmin())) return new Response("Unauthorized", { status: 401 });
  const t = new URL(req.url).searchParams.get("t");
  const fb = t === "feedback", ci = t === "checkedin";
  let q: any = srv().from(fb ? "feedback" : "participants").select("*");
  if (ci) q = q.not("checked_in_at", "is", null).order("checked_in_at"); else q = q.order("created_at");
  const { data } = await q; const rows: any[] = data ?? [];
  const cols = fb ? ["created_at", "name", "institution", "mobile", "overall", "arrangements", "session_ratings", "comments"]
    : ["reg_id", "full_name", "mobile", "whatsapp", "division", "sector", "unit", "institution", "qualification", "created_at", "checked_in_at"];
  const esc = (v: any) => { let s = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = "\ufeff" + [cols.join(","), ...rows.map(r => cols.map(c => esc(r[c])).join(","))].join("\n");
  const name = fb ? "feedback" : ci ? "checked-in" : "participants";
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=${name}.csv` } });
}
