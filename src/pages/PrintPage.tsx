import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStatistics } from '../context/StatisticsContext';
import { Screen } from '../components/Layout';
import { MetricGrid } from '../components/Metrics';
import { formatDateRange, formatNumber, plural, totalsOf } from '../lib/format';
import { ChevronRightIcon, PrinterIcon } from '../components/Icons';

export function PrintPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { groups, loading } = useStatistics();

  const yearParam = params.get('year');
  const onlyYear = yearParam ? Number(yearParam) : null;

  const visibleGroups = useMemo(
    () => (onlyYear ? groups.filter((group) => group.year === onlyYear) : groups),
    [groups, onlyYear],
  );
  const totals = totalsOf(visibleGroups);
  const generatedAt = new Date().toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Screen wide className="print-wrap">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link to={onlyYear ? `/archive/${onlyYear}` : '/archive'} className="btn btn-ghost h-11 px-4 text-sm font-semibold">
          <ChevronRightIcon className="h-4 w-4 rotate-180" />
          Назад
        </Link>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className="btn btn-primary h-11 px-5 text-sm">
            <PrinterIcon className="h-4 w-4" />
            Печать
          </button>
          {onlyYear ? (
            <button type="button" onClick={() => navigate('/print')} className="btn btn-ghost h-11 px-4 text-sm">
              Все годы
            </button>
          ) : null}
        </div>
      </div>

      <div className="glass print-sheet p-6 sm:p-8">
        <header className="border-b border-ink/15 pb-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/50">Компьютерная азбука</p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-ink">
            {onlyYear ? `Итоги за ${onlyYear} год` : 'Годовые итоги'}
          </h1>
          <p className="mt-1 text-[12.5px] text-ink/55">Сформировано: {generatedAt}</p>
        </header>

        {loading ? (
          <p className="py-8 text-center text-[14px] text-ink/60">Загружаем данные…</p>
        ) : visibleGroups.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-ink/60">Нет данных для печати.</p>
        ) : (
          <>
            <section className="mt-5">
              <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-ink/55">Сводка</h2>
              <MetricGrid users={totals.users} visits={totals.visits} lessons={totals.lessons} />
              <p className="mt-2 text-[12px] text-ink/55">
                {totals.years} {plural(totals.years, ['год', 'года', 'лет'])} · {totals.periods}{' '}
                {plural(totals.periods, ['период', 'периода', 'периодов'])} обучения
              </p>
            </section>

            {visibleGroups.map((group) => (
              <section key={group.year} className="mt-6 break-inside-avoid">
                <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-ink/15 pb-1.5">
                  <h2 className="text-[20px] font-semibold tracking-tight text-ink">{group.year} год</h2>
                  <p className="text-[12px] text-ink/55">
                    {group.periods} {plural(group.periods, ['период', 'периода', 'периодов'])} обучения
                  </p>
                </div>

                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr className="text-left text-[10.5px] uppercase tracking-[0.08em] text-ink/50">
                      <th className="py-1.5 pr-2 font-semibold">Период обучения</th>
                      <th className="py-1.5 px-2 text-right font-semibold">Пользователи</th>
                      <th className="py-1.5 px-2 text-right font-semibold">Посещения</th>
                      <th className="py-1.5 pl-2 text-right font-semibold">Занятия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.entries.map((entry) => (
                      <tr key={entry.id} className="border-t border-ink/10">
                        <td className="py-2 pr-2 text-ink/85">
                          {formatDateRange(entry.start_date, entry.end_date)}
                        </td>
                        <td className="py-2 px-2 text-right font-medium tabular-nums text-ink">
                          {formatNumber(entry.users_count)}
                        </td>
                        <td className="py-2 px-2 text-right font-medium tabular-nums text-ink">
                          {formatNumber(entry.visits_count)}
                        </td>
                        <td className="py-2 pl-2 text-right font-medium tabular-nums text-ink">
                          {formatNumber(entry.lessons_count)}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-ink/25 font-semibold">
                      <td className="py-2 pr-2 text-ink">Итого за {group.year}</td>
                      <td className="py-2 px-2 text-right tabular-nums text-ink">{formatNumber(group.users)}</td>
                      <td className="py-2 px-2 text-right tabular-nums text-ink">{formatNumber(group.visits)}</td>
                      <td className="py-2 pl-2 text-right tabular-nums text-ink">{formatNumber(group.lessons)}</td>
                    </tr>
                  </tbody>
                </table>
              </section>
            ))}
          </>
        )}

        <footer className="mt-8 border-t border-ink/15 pt-3 text-[10.5px] text-ink/45">
          Компьютерная азбука · Итоги — статистика программы по годам
        </footer>
      </div>
    </Screen>
  );
}
