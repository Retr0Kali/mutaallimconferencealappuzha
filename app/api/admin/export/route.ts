import { srv, requireAdmin } from "@/lib/db";
export async function GET(req: Request) {
  if (!(await requireAdmin())) return new Response("Unauthorized", { status: 401 });
  const fb = new URL(req.url).searchParams.get("t") === "feedback";
  const { data } = await srv().from(fb ? "feedback" : "participants").select("*").order("created_at"); const rows: any[] = data ?? [];
  const cols = fb ? ["created_at", "name", "institution", "mobile", "overall", "arrangements", "session_ratings", "comments"]
    : ["reg_id", "full_name", "mobile", "whatsapp", "division", "sector", "unit", "institution", "qualification", "created_at", "checked_in_at"];
  const esc = (v: any) => { let s = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = "\ufeff" + [cols.join(","), ...rows.map(r => cols.map(c => esc(r[c])).join(","))].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=${fb ? "feedback" : "participants"}.csv` } });
}
