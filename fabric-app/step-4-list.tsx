import { useSemanticModelQuery } from '@/hooks/use-semantic-model-query';

// The numbers come from the same semantic model as the report
const MISSED_DAYS = `EVALUATE
FILTER (
  ADDCOLUMNS ( CROSSJOIN ( SUMMARIZE ( cafe, cafe[CafeID], cafe[CafeName] ), VALUES ( dim_date[Date] ) ), "Att", [Attainment %] ),
  NOT ISBLANK ( [Att] ) && [Att] < 0.9
)
ORDER BY dim_date[Date] DESC`;

const isoDay = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10);
const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function App() {
  const { data, isLoading, error } = useSemanticModelQuery({ connection: 'cafesales', query: MISSED_DAYS });
  const days = data?.status !== 'success' ? [] : data.table.rows.map(([cafeId, cafe, date, att]) => (
    { key: `${cafeId}|${isoDay(date)}`, cafe: String(cafe), date: isoDay(date), att: Number(att) }));

  return (
    <main className="min-h-screen bg-stone-100 p-6 text-stone-900">
      <h1 className="mb-5 text-2xl font-semibold">Kaapivara Café <span className="font-normal text-stone-500">· Explain a miss</span></h1>
      <section className="rounded-xl border border-stone-200 bg-white p-5 md:w-1/2">
        <h2 className="mb-3 text-lg font-semibold">Days under 90% ({days.length})</h2>
        {isLoading && <p className="text-stone-500">Loading…</p>}
        {error && <p className="text-red-700">Could not read the model. Reload the page. ({error.message})</p>}
        <ul className="max-h-[70vh] divide-y divide-stone-100 overflow-auto">
          {days.map((d) => (
            <li key={d.key} className="flex gap-4 px-3 py-2.5 text-sm">
              <span className="w-16">{nice(d.date)}</span>
              <span className="flex-1 font-medium">{d.cafe}</span>
              <span className="text-red-700">{Math.min(89.9, d.att * 100).toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
