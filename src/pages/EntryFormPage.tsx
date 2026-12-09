import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStatistics } from '../context/StatisticsContext';
import { useToast } from '../context/ToastContext';
import { fetchStatisticById } from '../lib/data';
import { formatDateRange, formatNumber, plural, yearOfDate } from '../lib/format';
import type { StatInput } from '../lib/types';
import { PageTitle, Screen } from '../components/Layout';
import { TextField } from '../components/TextField';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  AlertIcon,
  CalendarIcon,
  CheckIcon,
  CloseIcon,
  LessonsIcon,
  SpinnerIcon,
  TrashIcon,
  UsersIcon,
  VisitsIcon,
} from '../components/Icons';

interface FormState {
  year: string;
  start: string;
  end: string;
  users: string;
  visits: string;
  lessons: string;
}

type FormErrors = Partial<Record<keyof FormState | 'form', string>>;

const CURRENT_YEAR = new Date().getFullYear();

function digitsOnly(value: string): string {
  return value.replace(/[^\d]/g, '').slice(0, 7);
}

export function EntryFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { addEntry, saveEntry, removeEntry, getEntry } = useStatistics();

  const presetYear = searchParams.get('year');
  const initialYear = presetYear && /^\d{4}$/.test(presetYear) ? presetYear : String(CURRENT_YEAR);

  const [form, setForm] = useState<FormState>({
    year: initialYear,
    start: '',
    end: '',
    users: '',
    visits: '',
    lessons: '',
  });
  const [initial, setInitial] = useState<FormState>(form);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isEdit || !id) return;
    const existing = getEntry(id);
    if (existing) {
      const next: FormState = {
        year: String(existing.year),
        start: existing.start_date,
        end: existing.end_date,
        users: String(existing.users_count),
        visits: String(existing.visits_count),
        lessons: String(existing.lessons_count),
      };
      setForm(next);
      setInitial(next);
      return;
    }

    let active = true;
    setLoadingEntry(true);
    fetchStatisticById(id)
      .then((row) => {
        if (!active) return;
        if (!row) {
          setNotFound(true);
          return;
        }
        const next: FormState = {
          year: String(row.year),
          start: row.start_date,
          end: row.end_date,
          users: String(row.users_count),
          visits: String(row.visits_count),
          lessons: String(row.lessons_count),
        };
        setForm(next);
        setInitial(next);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoadingEntry(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, getEntry]);

  const dirty = useMemo(
    () => (Object.keys(form) as (keyof FormState)[]).some((key) => form[key] !== initial[key]),
    [form, initial],
  );

  function update<K extends keyof FormState>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  }

  function handleStartChange(value: string) {
    setForm((prev) => {
      const year = yearOfDate(value);
      return { ...prev, start: value, year: year ? String(year) : prev.year };
    });
    setErrors((prev) => ({ ...prev, start: undefined, year: undefined, form: undefined }));
  }

  function validate(): FormErrors {
    const next: FormErrors = {};
    const yearNumber = Number(form.year);
    if (!form.year.trim()) next.year = 'Укажите год.';
    else if (!Number.isInteger(yearNumber) || yearNumber < 1900 || yearNumber > 2999)
      next.year = 'Год должен быть целым числом от 1900 до 2999.';

    if (!form.start) next.start = 'Укажите дату начала обучения.';
    if (!form.end) next.end = 'Укажите дату окончания обучения.';
    if (form.start && form.end && form.end < form.start)
      next.end = 'Дата окончания не может быть раньше даты начала.';
    if (form.start && form.year.trim() && yearNumber !== yearOfDate(form.start))
      next.year = 'Год должен совпадать с годом начала периода обучения.';

    const numeric: Array<[keyof FormState, string]> = [
      ['users', 'Количество пользователей'],
      ['visits', 'Количество посещений'],
      ['lessons', 'Количество занятий'],
    ];
    for (const [key, label] of numeric) {
      const value = form[key];
      if (value.trim() === '') {
        next[key] = `Укажите: ${label.toLowerCase()}.`;
      } else if (!/^\d+$/.test(value)) {
        next[key] = 'Только целое неотрицательное число.';
      }
    }
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const firstKey = Object.keys(found)[0];
      const element = document.querySelector<HTMLElement>(`[name="${firstKey}"]`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element?.focus({ preventScroll: true });
      return;
    }

    const payload: StatInput = {
      year: Number(form.year),
      start_date: form.start,
      end_date: form.end,
      users_count: Number(form.users),
      visits_count: Number(form.visits),
      lessons_count: Number(form.lessons),
    };

    setBusy(true);
    try {
      if (isEdit && id) {
        await saveEntry(id, payload);
        toast.success('Данные успешно сохранены');
      } else {
        await addEntry(payload);
        toast.success('Данные успешно сохранены');
      }
      navigate('/', { replace: true });
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Не удалось сохранить данные.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    setDeleting(true);
    try {
      await removeEntry(id);
      toast.success('Запись удалена');
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось удалить запись.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  function handleCancel() {
    if (dirty) {
      setConfirmLeave(true);
      return;
    }
    navigate('/');
  }

  const crossYear = form.start && form.end && yearOfDate(form.start) !== yearOfDate(form.end);
  const yearValid = /^\d{4}$/.test(form.year);
  const previewReady =
    yearValid && form.users !== '' && form.visits !== '' && form.lessons !== '';

  if (notFound) {
    return (
      <Screen>
        <PageTitle
          title="Запись не найдена"
          description="Возможно, запись была удалена или принадлежит другому аккаунту."
        />
        <button type="button" onClick={() => navigate('/archive')} className="btn btn-primary h-[54px] w-full text-[15px]">
          Открыть архив
        </button>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageTitle
        eyebrow={isEdit ? 'Редактирование' : 'Новая запись'}
        title={isEdit ? 'Изменить данные' : 'Добавить данные'}
        description={
          isEdit
            ? 'Обновите показатели периода — годовые итоги пересчитаются автоматически.'
            : 'Заполните показатели за период обучения. Итоги за год считаются автоматически.'
        }
        back={
          <button type="button" onClick={handleCancel} className="btn btn-ghost h-11 px-3.5 text-sm font-semibold">
            <CloseIcon className="h-4 w-4" />
            Отмена
          </button>
        }
      />

      <form onSubmit={handleSubmit} noValidate className="glass animate-fade-up p-4 sm:p-6">
        {loadingEntry ? (
          <div className="flex items-center justify-center gap-2 py-16 text-ink/80">
            <SpinnerIcon />
            <span className="text-sm font-medium">Загружаем запись…</span>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
              <TextField
                label="Год"
                name="year"
                type="text"
                inputMode="numeric"
                value={form.year}
                onChange={(value) => update('year', digitsOnly(value).slice(0, 4))}
                placeholder="2026"
                max={2999}
                error={errors.year}
                hint="Можно любой год"
                required
              />
              <div className="hidden sm:block" />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextField
                label="Начало обучения"
                name="start"
                type="date"
                value={form.start}
                onChange={handleStartChange}
                icon={<CalendarIcon className="h-[18px] w-[18px]" />}
                error={errors.start}
                required
              />
              <TextField
                label="Окончание обучения"
                name="end"
                type="date"
                value={form.end}
                onChange={(value) => update('end', value)}
                min={form.start || undefined}
                icon={<CalendarIcon className="h-[18px] w-[18px]" />}
                error={errors.end}
                required
              />
            </div>

            {form.start && form.end && form.end >= form.start ? (
              <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] text-ink/75">
                <CalendarIcon className="h-3.5 w-3.5" />
                Период: {formatDateRange(form.start, form.end)}
                {crossYear ? ' · переходит на следующий год' : ''}
              </p>
            ) : null}

            <div className="my-5 h-px bg-white/45" />

            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                label="Пользователи"
                name="users"
                type="text"
                inputMode="numeric"
                value={form.users}
                onChange={(value) => update('users', digitsOnly(value))}
                placeholder="0"
                icon={<UsersIcon className="h-[18px] w-[18px]" />}
                error={errors.users}
                required
              />
              <TextField
                label="Посещения"
                name="visits"
                type="text"
                inputMode="numeric"
                value={form.visits}
                onChange={(value) => update('visits', digitsOnly(value))}
                placeholder="0"
                icon={<VisitsIcon className="h-[18px] w-[18px]" />}
                error={errors.visits}
                required
              />
              <TextField
                label="Занятия"
                name="lessons"
                type="text"
                inputMode="numeric"
                value={form.lessons}
                onChange={(value) => update('lessons', digitsOnly(value))}
                placeholder="0"
                icon={<LessonsIcon className="h-[18px] w-[18px]" />}
                error={errors.lessons}
                required
              />
            </div>

            {errors.form ? (
              <div className="mt-4 flex items-start gap-2 rounded-2xl bg-red-100/80 px-3.5 py-3 text-[13.5px] font-medium leading-snug text-red-800">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errors.form}</span>
              </div>
            ) : null}

            {previewReady ? (
              <div className="mt-5 rounded-2xl border border-white/50 bg-white/35 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/72">
                  Итоги за {form.year} год с учётом этой записи
                </p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink/75">
                  {formatNumber(Number(form.users))} {plural(Number(form.users), ['пользователь', 'пользователя', 'пользователей'])} ·{' '}
                  {formatNumber(Number(form.visits))} {plural(Number(form.visits), ['посещение', 'посещения', 'посещений'])} ·{' '}
                  {formatNumber(Number(form.lessons))} {plural(Number(form.lessons), ['занятие', 'занятия', 'занятий'])}
                </p>
              </div>
            ) : null}

            <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
              <button type="submit" disabled={busy} className="btn btn-primary h-[58px] text-[16px]">
                {busy ? <SpinnerIcon /> : <CheckIcon className="h-5 w-5" />}
                {busy ? 'Сохраняем…' : 'Сохранить'}
              </button>
              <button type="button" onClick={handleCancel} className="btn btn-ghost h-[58px] px-7 text-[16px]">
                Отмена
              </button>
            </div>

            {isEdit ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-[14px] font-semibold text-red-800/80 transition hover:bg-red-100/50"
              >
                <TrashIcon className="h-4 w-4" />
                Удалить запись
              </button>
            ) : null}
          </>
        )}
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Удалить запись?"
        description="Период обучения будет удалён безвозвратно, годовые итоги пересчитаются автоматически."
        confirmLabel="Удалить"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />

      <ConfirmDialog
        open={confirmLeave}
        title="Выйти без сохранения?"
        description="Введённые данные не сохранятся."
        confirmLabel="Выйти"
        cancelLabel="Продолжить"
        onConfirm={() => navigate('/')}
        onCancel={() => setConfirmLeave(false)}
      />
    </Screen>
  );
}
