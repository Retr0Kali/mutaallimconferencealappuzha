import Link from "next/link"; import { pub } from "@/lib/db"; import FeedbackForm from "@/components/FeedbackForm";
export const dynamic = "force-dynamic";
export const metadata = { title: "അഭിപ്രായം | SSF ആലപ്പുഴ മുത്തഅല്ലിം സമ്മേളനം" };
export default async function Page() {
  const db = pub();
  const [{ data: ev }, { data: prog }] = await Promise.all([db.from("event").select("title,feedback_open").single(), db.from("programmes").select("id,title,topic").order("sort")]);
  return <main className="geo min-h-screen px-5 py-10"><div className="max-w-md mx-auto space-y-5">
    <h1 className="text-2xl font-bold text-gold">നിങ്ങളുടെ അഭിപ്രായം</h1>
    {ev?.feedback_open ? <FeedbackForm sessions={prog ?? []} /> : <p className="py-10 text-center">അഭിപ്രായ ഫോം ഇപ്പോൾ തുറന്നിട്ടില്ല. സമ്മേളനത്തിന് ശേഷം ഇവിടെ അഭിപ്രായം അറിയിക്കാം.</p>}
    <p className="text-center"><Link href="/" className="underline text-sm">ഹോം</Link></p></div></main>;
}
