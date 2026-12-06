import type { StatEntry, YearGroup } from './types';

const numberFormatter = new Intl.NumberFormat('ru-RU');

export function formatNumber(value: number): string {
  return numberFormatter.format(Number.isFinite(value) ? value : 0);
}

export function plural(count: number, forms: [string, string, string]): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function pluralUsers(count: number): string {
  return plural(count, ['пользователь', 'пользователя', 'пользователей']);
}

/** 'YYYY-MM-DD' -> 'ДД.ММ.ГГГГ' без сдвигов часового пояса */
export function formatDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return `${d}.${m}.${y}`;
}

export function formatDateRange(start: string, end: string): string {
  return `${formatDate(start)} — ${formatDate(end)}`;
}

export function yearOfDate(iso: string): number | null {
  const year = Number(iso.slice(0, 4));
  return Number.isFinite(year) && year > 0 ? year : null;
}

export function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Группировка записей по годам: суммы показателей за каждый год */
export function groupByYear(rows: StatEntry[]): YearGroup[] {
  const map = new Map<number, YearGroup>();

  for (const row of rows) {
    const group = map.get(row.year);
    if (group) {
      group.users += row.users_count;
      group.visits += row.visits_count;
      group.lessons += row.lessons_count;
      group.periods += 1;
      group.entries.push(row);
    } else {
      map.set(row.year, {
        year: row.year,
        users: row.users_count,
        visits: row.visits_count,
        lessons: row.lessons_count,
        periods: 1,
        entries: [row],
      });
    }
  }

  const groups = Array.from(map.values());
  groups.sort((a, b) => b.year - a.year);
  for (const group of groups) {
    group.entries.sort((a, b) => {
      if (a.start_date === b.start_date) return b.created_at.localeCompare(a.created_at);
      return b.start_date.localeCompare(a.start_date);
    });
  }
  return groups;
}

export function totalsOf(groups: YearGroup[]) {
  return groups.reduce(
    (acc, group) => ({
      users: acc.users + group.users,
      visits: acc.visits + group.visits,
      lessons: acc.lessons + group.lessons,
      periods: acc.periods + group.periods,
      years: acc.years + 1,
    }),
    { users: 0, visits: 0, lessons: 0, periods: 0, years: 0 },
  );
}

export function formatDateLong(iso: string): string {
  if (!iso) return '';
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return formatDate(iso);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
