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

  const [picked, setPicked] = useState<Day>();
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // READ: the reasons come from the SQL database
  const load = useCallback(async () => {
    const db = (await getRayfinClient()).connectors.cafedb;
    const [list, rows, managers] = await Promise.all([
      db.Reason.findMany(),
      db.MissReason.select(['reasonId', 'cafeId', 'missDate', 'reason', 'comment']).orderBy({ reasonId: 'desc' }).first(500).execute(),
      db.CafeManager.findMany(),
    ]);
    setReasons((list as Choice[]).sort((a, b) => a.sortOrder - b.sortOrder).map((r) => r.reason));
    setSaved(rows as Saved[]);
    setMyCafes((managers as Person[]).filter((m) => m.email.toLowerCase() === me).map((m) => m.cafeId));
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

  // WHO SEES WHAT: a manager gets their own café
  const days = useMemo<Day[]>(() => {
    if (data?.status !== 'success') return [];
    const all = data.table.rows.map(([cafeId, cafe, date, att]) => (
      { key: `${cafeId}|${isoDay(date)}`, cafeId: String(cafeId), cafe: String(cafe), date: isoDay(date), att: Number(att) }));
    return all.filter((d) => myCafes.includes(d.cafeId));
  }, [data, myCafes]);

  const answers = (d: Day) => saved.filter((s) => s.cafeId === d.cafeId && isoDay(s.missDate) === d.date);
  const last = picked && answers(picked)[0];
  const button = 'rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-40';

  return (
    <main className="min-h-screen bg-stone-100 p-6 text-stone-900">
      <h1 className="mb-5 text-2xl font-semibold">Kaapivara Café <span className="font-normal text-stone-500">· Explain a miss</span></h1>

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
                  <span className="w-32 text-right text-stone-500">{answers(d).length ? 'Explained' : 'Needs a reason'}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-semibold">{picked ? `${picked.cafe}, ${nice(picked.date)}` : 'Pick a day'}</h2>

          {last && (
            <div className="mb-4 rounded-lg bg-stone-50 p-4 text-sm">
              <p className="font-semibold">{last.reason}</p>
              <p>{last.comment}</p>
            </div>
          )}

          {picked && !last && (
            <>
              <div className="mb-4 flex flex-wrap gap-2">
                {reasons.map((r) => (
                  <button key={r} onClick={() => setReason(r)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium ${reason === r ? 'border-amber-900 bg-amber-900 text-white' : 'border-stone-300'}`}>{r}</button>
                ))}
              </div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300}
                placeholder="What happened?" className="mb-4 w-full rounded-lg border border-stone-300 p-3 text-sm" />
              <button disabled={!reason || busy} onClick={() => saveReason(picked)} className={`${button} bg-amber-900 text-white`}>{busy ? 'Saving…' : 'Save reason'}</button>
            </>
          )}

          {message && <p className="mt-4 text-sm font-medium">{message}</p>}
        </section>
      </div>
    </main>
  );
}
