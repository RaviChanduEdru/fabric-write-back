import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/hooks/auth.context';
import { useSemanticModelQuery } from '@/hooks/use-semantic-model-query';
import { getRayfinClient } from '@/lib/rayfin-client';

// The numbers come from the same semantic model as the report
const MISSED_DAYS = `EVALUATE
FILTER (
  ADDCOLUMNS ( CROSSJOIN ( SUMMARIZE ( cafe, cafe[CafeID], cafe[CafeName] ), VALUES ( dim_date[Date] ) ), "Att", [Attainment %] ),
  NOT ISBLANK ( [Att] ) && [Att] < 0.9
)
ORDER BY dim_date[Date] DESC`;

type Day = { key: string; cafeId: string; cafe: string; date: string; att: number };
type Saved = { reasonId: number; cafeId: string; missDate: Date | string; reason: string; comment?: string | null };
type Review = { reasonId: number; decision: string; note?: string | null };
type Choice = { reason: string; sortOrder: number };
type Person = { email: string; cafeId: string };

const isoDay = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10);
const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function App() {
  const me = (useAuth().session?.user?.email ?? '').toLowerCase();
  const { data, isLoading, error } = useSemanticModelQuery({ connection: 'cafesales', query: MISSED_DAYS });

  const [reasons, setReasons] = useState<string[]>([]);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [myCafes, setMyCafes] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [leader, setLeader] = useState(false);

  const [picked, setPicked] = useState<Day>();
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // READ: the reasons and the decisions come from the SQL database
  const load = useCallback(async () => {
    const db = (await getRayfinClient()).connectors.cafedb;
    const [list, rows, managers, decisions, leaders] = await Promise.all([
      db.Reason.findMany(),
      db.MissReason.select(['reasonId', 'cafeId', 'missDate', 'reason', 'comment']).orderBy({ reasonId: 'desc' }).first(500).execute(),
      db.CafeManager.findMany(),
      db.ReasonReview.select(['reasonId', 'decision', 'note']).orderBy({ reviewId: 'desc' }).first(500).execute(),
      db.Leader.findMany(),
    ]);
    setReasons((list as Choice[]).sort((a, b) => a.sortOrder - b.sortOrder).map((r) => r.reason));
    setSaved(rows as Saved[]);
    setMyCafes((managers as Person[]).filter((m) => m.email.toLowerCase() === me).map((m) => m.cafeId));
    setReviews(decisions as Review[]);
    setLeader((leaders as Person[]).some((l) => l.email.toLowerCase() === me));
  }, [me]);

  useEffect(() => { load().catch((e) => setMessage(`Could not read the database: ${(e as Error).message}`)); }, [load]);

  // SAVE: one helper. Save, read again, show the message
  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    try { await work(); await load(); setReason(''); setText(''); setMessage(done); }
    catch (e) { setMessage(`Not saved: ${(e as Error).message}`); }
    finally { setBusy(false); }
  }
  const saveReason = (d: Day) => run(async () => {
    const db = (await getRayfinClient()).connectors.cafedb;
    await db.MissReason.create({ cafeId: d.cafeId, missDate: new Date(`${d.date}T00:00:00Z`), reason, comment: text.trim() || undefined });
  }, `Saved: ${d.cafe}, ${nice(d.date)}, ${reason}.`);
  const decide = (s: Saved, decision: string) => run(async () => {
    const db = (await getRayfinClient()).connectors.cafedb;
    await db.ReasonReview.create({ reasonId: s.reasonId, decision, note: text.trim() || undefined });
  }, `${decision}.`);

  // WHO SEES WHAT: a manager gets their own café, leadership gets them all
  const days = useMemo<Day[]>(() => {
    if (data?.status !== 'success') return [];
    const all = data.table.rows.map(([cafeId, cafe, date, att]) => (
      { key: `${cafeId}|${isoDay(date)}`, cafeId: String(cafeId), cafe: String(cafe), date: isoDay(date), att: Number(att) }));
    return leader ? all : all.filter((d) => myCafes.includes(d.cafeId));
  }, [data, leader, myCafes]);

  // THE CONVERSATION: every reason for one day, newest first, each with its decision
  const answers = (d: Day) => saved.filter((s) => s.cafeId === d.cafeId && isoDay(s.missDate) === d.date);
  const reviewOf = (s?: Saved) => reviews.find((r) => r.reasonId === s?.reasonId);
  const status = (d: Day) => {
    const all = answers(d);
    return reviewOf(all[0])?.decision ?? (all.length > 1 ? 'Answered' : all.length ? 'Explained' : 'Needs a reason');
  };

  const talk = picked ? answers(picked) : [];
  const last = talk[0];
  const mine = !!picked && myCafes.includes(picked.cafeId);
  const canExplain = mine && (!last || reviewOf(last)?.decision === 'Challenged');
  const canDecide = leader && !!last && !reviewOf(last);
  const button = 'rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-40';

  return (
    <main className="min-h-screen bg-stone-100 p-6 text-stone-900">
      <header className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Kaapivara Café <span className="font-normal text-stone-500">· Explain a miss</span></h1>
        <span className="rounded-full bg-amber-100 px-4 py-1.5 text-sm font-semibold text-amber-900">{leader ? 'Leadership' : 'Store manager'}</span>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-semibold">Days under 90% ({days.length})</h2>
          {isLoading && <p className="text-stone-500">Loading…</p>}
          {error && <p className="text-red-700">Could not read the model. Reload the page. ({error.message})</p>}
          <ul className="max-h-[70vh] divide-y divide-stone-100 overflow-auto">
            {days.map((d) => (
              <li key={d.key}>
                <button onClick={() => { setPicked(d); setReason(''); setText(''); setMessage(''); }}
                  className={`flex w-full items-center gap-4 px-3 py-2.5 text-left text-sm hover:bg-stone-50 ${picked?.key === d.key ? 'bg-amber-50' : ''}`}>
                  <span className="w-16">{nice(d.date)}</span>
                  <span className="flex-1 font-medium">{d.cafe}</span>
                  <span className="text-red-700">{Math.min(89.9, d.att * 100).toFixed(1)}%</span>
                  <span className="w-32 text-right text-stone-500">{status(d)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-semibold">{picked ? `${picked.cafe}, ${nice(picked.date)}` : 'Pick a day'}</h2>

          {[...talk].reverse().map((s) => (
            <div key={s.reasonId} className="mb-4 rounded-lg bg-stone-50 p-4 text-sm">
              <p className="font-semibold">{s.reason}</p>
              <p>{s.comment}</p>
              {reviewOf(s) && <p className="mt-3 border-t border-stone-200 pt-3"><b>{reviewOf(s)?.decision}</b> {reviewOf(s)?.note}</p>}
            </div>
          ))}

          {picked && canExplain && (
            <>
              <div className="mb-4 flex flex-wrap gap-2">
                {reasons.map((r) => (
                  <button key={r} onClick={() => setReason(r)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium ${reason === r ? 'border-amber-900 bg-amber-900 text-white' : 'border-stone-300'}`}>{r}</button>
                ))}
              </div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300}
                placeholder={last ? 'Your answer' : 'What happened?'} className="mb-4 w-full rounded-lg border border-stone-300 p-3 text-sm" />
              <button disabled={!reason || busy} onClick={() => saveReason(picked)} className={`${button} bg-amber-900 text-white`}>{busy ? 'Saving…' : last ? 'Send answer' : 'Save reason'}</button>
            </>
          )}

          {canDecide && (
            <>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300}
                placeholder="Add a note" className="mb-4 w-full rounded-lg border border-stone-300 p-3 text-sm" />
              <div className="flex gap-3">
                <button disabled={busy} onClick={() => decide(last, 'Accepted')} className={`${button} bg-emerald-700 text-white`}>Accept</button>
                <button disabled={busy || !text.trim()} onClick={() => decide(last, 'Challenged')} className={`${button} border border-red-700 text-red-700`}>Challenge</button>
              </div>
            </>
          )}

          {picked && !last && !mine && <p className="text-sm text-stone-500">Waiting for the store manager.</p>}
          {message && <p className="mt-4 text-sm font-medium">{message}</p>}
        </section>
      </div>
    </main>
  );
}
