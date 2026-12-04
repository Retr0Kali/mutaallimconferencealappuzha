"use client";
import { useState } from "react";
type S = { id: number; title: string; topic?: string | null };
const Stars = ({ v, set }: { v: number; set: (n: number) => void }) => <div className="flex gap-1" role="radiogroup">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={`${n}`} onClick={() => set(v === n ? 0 : n)} className={`text-4xl leading-none p-1 ${n <= v ? "text-gold" : "text-white/25"}`}>★</button>)}</div>;
export default function FeedbackForm({ sessions }: { sessions: S[] }) {
  const [f, setF] = useState<any>({ overall: 0, arrangements: 0, sessions: {}, comments: "", name: "", institution: "", mobile: "", hp: "" });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false);
  const submit = async () => {
    if (!f.overall) return setErr("മൊത്തത്തിലുള്ള റേറ്റിംഗ് നൽകുക");
    if (!f.name.trim() || !f.institution.trim()) return setErr("പേരും സ്ഥാപനവും നൽകുക");
    if (!/^[6-9]\d{9}$/.test(f.mobile)) return setErr("ശരിയായ 10 അക്ക ഫോൺ നമ്പർ നൽകുക");
    setBusy(true); setErr("");
    const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const j = await res.json().catch(() => ({})); setBusy(false);
    if (!res.ok) return setErr(j.error || "പിശക് സംഭവിച്ചു"); setDone(true);
  };
  if (done) return <div className="text-center space-y-3 py-10"><div className="text-6xl">🤲</div><h2 className="text-2xl font-bold text-gold">നന്ദി!</h2><p>നിങ്ങളുടെ അഭിപ്രായം ഞങ്ങൾക്ക് ലഭിച്ചു.</p></div>;
  const L = (t: string) => <span className="font-bold">{t} <b className="text-gold">*</b></span>;
  return <div className="space-y-6">
    <div className="space-y-2"><p className="font-bold">സമ്മേളനം മൊത്തത്തിൽ <b className="text-gold">*</b></p><Stars v={f.overall} set={n => setF({ ...f, overall: n })} /></div>
    <div className="space-y-2"><p className="font-bold">ക്രമീകരണങ്ങൾ (സ്ഥലം, ഭക്ഷണം, സംഘാടനം)</p><Stars v={f.arrangements} set={n => setF({ ...f, arrangements: n })} /></div>
    {sessions.length > 0 && <div className="space-y-3"><p className="font-bold">സെഷനുകൾ</p>
      {sessions.map(s => <div key={s.id} className="bg-em p-3 rounded-xl space-y-1"><p className="text-sm">{s.title}{s.topic ? ` – ${s.topic}` : ""}</p><Stars v={f.sessions[s.id] || 0} set={n => setF({ ...f, sessions: { ...f.sessions, [s.id]: n } })} /></div>)}</div>}
    <label className="block space-y-1"><span className="font-bold">നിങ്ങളുടെ അഭിപ്രായം / നിർദേശങ്ങൾ</span><textarea className="inp" rows={4} maxLength={1000} value={f.comments} onChange={e => setF({ ...f, comments: e.target.value })} /></label>
    <label className="block space-y-1">{L("പേര്")}<input className="inp" maxLength={100} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
    <label className="block space-y-1">{L("സ്ഥാപനം")}<input className="inp" maxLength={200} value={f.institution} onChange={e => setF({ ...f, institution: e.target.value })} /></label>
    <label className="block space-y-1">{L("ഫോൺ നമ്പർ")}<input className="inp" type="tel" inputMode="numeric" maxLength={10} value={f.mobile} onChange={e => setF({ ...f, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
    <input tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} value={f.hp} onChange={e => setF({ ...f, hp: e.target.value })} />
    {err && <p role="alert" className="text-red-300 text-sm">{err}</p>}
    <button disabled={busy} onClick={submit} className="w-full py-3 rounded-full bg-gold text-em2 font-bold disabled:opacity-50">{busy ? "..." : "അഭിപ്രായം അയക്കുക"}</button>
  </div>;
}
