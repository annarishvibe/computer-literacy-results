import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStatistics } from '../context/StatisticsContext';
import { useToast } from '../context/ToastContext';
import { PageTitle, Screen } from '../components/Layout';
import { MetricGrid, Metric } from '../components/Metrics';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { exportStatisticsToExcel } from '../lib/excel';
import { formatDate, formatDateRange, formatNumber, plural } from '../lib/format';
import type { StatEntry } from '../lib/types';
import {
  AlertIcon,
  ChevronRightIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  PrinterIcon,
  SpinnerIcon,
  TrashIcon,
} from '../components/Icons';

export function YearPage() {
  const { year } = useParams<{ year: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { groups, entries, loading, error, removeEntry } = useStatistics();

  const [toDelete, setToDelete] = useState<StatEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const yearNumber = Number(year);
  const group = useMemo(() => groups.find((item) => item.year === yearNumber) ?? null, [groups, yearNumber]);

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await removeEntry(toDelete.id);
      toast.success('Запись удалена');
      setToDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось удалить запись.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleExport() {
    if (!group) return;
    try {
      const file = await exportStatisticsToExcel(entries, groups);
      toast.success(`Файл ${file} сохранён`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось выгрузить Excel.');
    }
  }

  if (loading && !group) {
    return (
      <Screen>
        <PageTitle title="Загрузка…" back={<Link to="/archive" className="btn btn-ghost h-11 px-3.5 text-sm font-semibold">← Архив</Link>} />
        <div className="glass flex items-center justify-center gap-2 py-14 text-ink/80">
          <SpinnerIcon className="h-5 w-5" />
          <span className="text-sm font-medium">Загружаем данные…</span>
        </div>
      </Screen>
    );
  }

  if (!group) {
    return (
      <Screen>
        <PageTitle title="Год не найден" description="В архиве нет записей за этот год." />
        {error ? <p className="mb-4 text-[13.5px] font-medium text-white drop-shadow-[0_1px_6px_rgba(8,34,92,0.45)]">{error}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => navigate('/archive')} className="btn btn-ghost h-[54px] text-[15px]">
            Открыть архив
          </button>
          <Link to={`/add?year=${Number.isFinite(yearNumber) ? yearNumber : ''}`} className="btn btn-primary h-[54px] text-[15px]">
            <PlusIcon className="h-5 w-5" />
            Добавить период
          </Link>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageTitle
        eyebrow="Год"
        title={String(group.year)}
        description={`${group.periods} ${plural(group.periods, ['период', 'периода', 'периодов'])} обучения · итоги рассчитаны автоматически`}
        back={
          <Link to="/archive" className="btn btn-ghost h-11 px-3.5 text-sm font-semibold">
            <ChevronRightIcon className="h-4 w-4 rotate-180" />
            Архив
          </Link>
        }
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={handleExport} className="btn btn-ghost h-11 px-3.5 text-sm" title="Скачать Excel">
              <DownloadIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(`/print?year=${group.year}`)}
              className="btn btn-ghost h-11 px-3.5 text-sm"
              title="Печать за год"
            >
              <PrinterIcon className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <section className="glass animate-fade-up p-4 sm:p-5">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/72">Итоги за {group.year} год</p>
        <MetricGrid users={group.users} visits={group.visits} lessons={group.lessons} />
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink/75">
          Сумма всех периодов обучения за год. При изменении или удалении записи итоги пересчитываются автоматически.
        </p>
      </section>

      <div className="mt-4 flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-ink/85">Периоды обучения</h2>
        <Link to={`/add?year=${group.year}`} className="btn btn-ghost h-10 px-3.5 text-[13px]">
          <PlusIcon className="h-4 w-4" />
          Добавить
        </Link>
      </div>

      <div className="mt-3 space-y-2.5">
        {group.entries.map((entry, index) => (
          <article
            key={entry.id}
            className="glass glass-soft animate-fade-up rounded-[24px] p-4"
            style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">Период</p>
                <p className="text-[15.5px] font-semibold tracking-tight text-ink">
                  {formatDateRange(entry.start_date, entry.end_date)}
                </p>
                <p className="mt-0.5 text-[12px] text-ink/72">
                  {formatDate(entry.start_date)} — {formatDate(entry.end_date)} · добавлено{' '}
                  {new Date(entry.created_at).toLocaleDateString('ru-RU')}
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Link
                  to={`/edit/${entry.id}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/45 text-ink/85 transition hover:bg-white/65 hover:text-ink active:scale-95"
                  aria-label="Редактировать запись"
                  title="Редактировать"
                >
                  <PencilIcon className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setToDelete(entry)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/45 text-red-700/75 transition hover:bg-red-100/70 hover:text-red-800 active:scale-95"
                  aria-label="Удалить запись"
                  title="Удалить"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/35 px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/65">Пользователи</p>
                <p className="mt-0.5 text-[17px] font-semibold text-ink">{formatNumber(entry.users_count)}</p>
              </div>
              <div className="rounded-xl bg-white/35 px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/65">Посещения</p>
                <p className="mt-0.5 text-[17px] font-semibold text-ink">{formatNumber(entry.visits_count)}</p>
              </div>
              <div className="rounded-xl bg-white/35 px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/65">Занятия</p>
                <p className="mt-0.5 text-[17px] font-semibold text-ink">{formatNumber(entry.lessons_count)}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="glass mt-4 animate-fade-up p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/72">Общие итоги за год</p>
            <p className="mt-1 text-[14px] font-semibold text-ink">{group.year} год</p>
          </div>
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3 sm:max-w-md">
            <Metric label="Пользователи" value={group.users} tone="users" compact />
            <Metric label="Посещения" value={group.visits} tone="visits" compact />
            <Metric label="Занятия" value={group.lessons} tone="lessons" compact />
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <button type="button" onClick={() => navigate('/print?year=' + group.year)} className="btn btn-ghost h-[52px] text-[14.5px]">
          <PrinterIcon className="h-4 w-4" />
          Печать за {group.year} год
        </button>
        <button type="button" onClick={handleExport} className="btn btn-ghost h-[52px] text-[14.5px]">
          <DownloadIcon className="h-4 w-4" />
          Выгрузить в Excel
        </button>
      </div>

      {error ? (
        <p className="caption-glass mt-4 text-[12.5px] font-medium">
          <AlertIcon className="h-4 w-4" />
          {error}
        </p>
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Удалить период?"
        description={
          toDelete
            ? `Период ${formatDateRange(toDelete.start_date, toDelete.end_date)} будет удалён. Годовые итоги за ${group.year} пересчитаются.`
            : undefined
        }
        confirmLabel="Удалить"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </Screen>
  );
}
