import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStatistics } from '../context/StatisticsContext';
import { useToast } from '../context/ToastContext';
import { PageTitle, Screen } from '../components/Layout';
import { MetricGrid } from '../components/Metrics';
import { exportStatisticsToExcel } from '../lib/excel';
import { formatNumber, plural, totalsOf } from '../lib/format';
import {
  AlertIcon,
  ChevronRightIcon,
  DownloadIcon,
  PlusIcon,
  PrinterIcon,
  SpinnerIcon,
} from '../components/Icons';

export function ArchivePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { groups, entries, loading, error, reload } = useStatistics();
  const [exporting, setExporting] = useState(false);
  const totals = totalsOf(groups);

  async function handleExport() {
    if (entries.length === 0) {
      toast.info('Пока нечего выгружать — добавьте данные.');
      return;
    }
    setExporting(true);
    try {
      const file = await exportStatisticsToExcel(entries, groups);
      toast.success(`Файл ${file} сохранён`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось выгрузить Excel.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <Screen>
      <PageTitle
        eyebrow="Все годы"
        title="Архив"
        description="Данные сгруппированы по годам — от новых к старым. Нажмите на год, чтобы увидеть периоды обучения."
        back={
          <Link to="/" className="btn btn-ghost h-11 px-3.5 text-sm font-semibold">
            <ChevronRightIcon className="h-4 w-4 rotate-180" />
            Главная
          </Link>
        }
        actions={
          <Link to="/add" className="btn btn-ghost h-11 px-4 text-sm font-semibold">
            <PlusIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Добавить</span>
          </Link>
        }
      />

      {error ? (
        <div className="glass animate-fade-up p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-700">
            <AlertIcon className="h-6 w-6" />
          </div>
          <p className="text-[14.5px] leading-relaxed text-ink/75">{error}</p>
          <button type="button" onClick={() => void reload()} className="btn btn-ghost mt-4 h-11 px-5 text-sm">
            Повторить
          </button>
        </div>
      ) : loading ? (
        <div className="glass flex items-center justify-center gap-2 py-14 text-ink/80">
          <SpinnerIcon className="h-5 w-5" />
          <span className="text-sm font-medium">Загружаем архив…</span>
        </div>
      ) : groups.length === 0 ? (
        <div className="glass animate-fade-up p-6 text-center sm:p-8">
          <p className="text-[19px] font-semibold text-ink">Архив пока пуст</p>
          <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-ink/82">
            Добавьте первый период обучения — он появится здесь и сгруппируется по году.
          </p>
          <Link to="/add" className="btn btn-primary mt-5 h-[54px] px-6 text-[15px]">
            <PlusIcon className="h-5 w-5" />
            Добавить данные
          </Link>
        </div>
      ) : (
        <>
          <section className="glass animate-fade-up p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/72">Всего в архиве</p>
                <p className="mt-1 text-[15px] font-semibold text-ink">
                  {totals.years} {plural(totals.years, ['год', 'года', 'лет'])} · {totals.periods}{' '}
                  {plural(totals.periods, ['период', 'периода', 'периодов'])} обучения
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="btn btn-ghost h-11 px-4 text-[13.5px]"
                  title="Скачать Excel со всеми годами"
                >
                  {exporting ? <SpinnerIcon className="h-4 w-4" /> : <DownloadIcon className="h-4 w-4" />}
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/print')}
                  className="btn btn-ghost h-11 px-4 text-[13.5px]"
                  title="Печать годовых итогов"
                >
                  <PrinterIcon className="h-4 w-4" />
                  Печать
                </button>
              </div>
            </div>
            <div className="mt-4">
              <MetricGrid users={totals.users} visits={totals.visits} lessons={totals.lessons} compact />
            </div>
          </section>

          <div className="mt-4 space-y-3 sm:mt-5">
            {groups.map((group, index) => (
              <Link
                key={group.year}
                to={`/archive/${group.year}`}
                className="glass group block animate-fade-up p-4 transition-all duration-300 ease-apple hover:-translate-y-0.5 hover:bg-white/20 active:scale-[0.995] sm:p-5"
                style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/65">Год</p>
                    <p className="text-[30px] font-semibold leading-none tracking-tight text-ink">{group.year}</p>
                    <p className="mt-1.5 text-[12.5px] text-ink/75">
                      {group.periods} {plural(group.periods, ['период', 'периода', 'периодов'])} обучения
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="chip hidden sm:inline-flex">{formatNumber(group.users)} польз.</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/45 text-ink/72 transition group-hover:translate-x-0.5 group-hover:text-ink/85">
                      <ChevronRightIcon className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <div className="mt-3.5">
                  <MetricGrid users={group.users} visits={group.visits} lessons={group.lessons} compact />
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-5 flex justify-center">
            <p className="caption-glass text-[11.5px] font-medium">
              Экспорт и печать содержат те же значения, что и на экране
            </p>
          </div>
        </>
      )}
    </Screen>
  );
}
