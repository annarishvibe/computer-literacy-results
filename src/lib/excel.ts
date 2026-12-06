import type { StatEntry, YearGroup } from './types';
import { formatDate } from './format';

function autoWidth(rows: Array<Record<string, string | number>>, min = 12, max = 34) {
  const keys = rows.length ? Object.keys(rows[0]) : [];
  return keys.map((key) => {
    const lengths = rows.map((row) => String(row[key] ?? '').length);
    const width = Math.max(key.length, ...lengths) + 4;
    return { wch: Math.min(max, Math.max(min, width)) };
  });
}

/**
 * Выгрузка статистики в XLSX: годовые итоги + все периоды обучения.
 * Библиотека xlsx загружается отдельным чанком только в момент экспорта.
 */
export async function exportStatisticsToExcel(rows: StatEntry[], groups: YearGroup[]): Promise<string> {
  const XLSX = await import('xlsx');

  const summaryRows: Array<Record<string, string | number>> = groups.map((group) => ({
    Год: group.year,
    Пользователи: group.users,
    Посещения: group.visits,
    Занятия: group.lessons,
    'Периодов обучения': group.periods,
  }));

  const total = groups.reduce(
    (acc, group) => ({
      Пользователи: acc.Пользователи + group.users,
      Посещения: acc.Посещения + group.visits,
      Занятия: acc.Занятия + group.lessons,
      'Периодов обучения': acc['Периодов обучения'] + group.periods,
    }),
    { Пользователи: 0, Посещения: 0, Занятия: 0, 'Периодов обучения': 0 },
  );

  if (summaryRows.length > 0) {
    summaryRows.push({ Год: 'Всего', ...total });
  }

  const periodRows = [...rows]
    .sort((a, b) => b.year - a.year || b.start_date.localeCompare(a.start_date))
    .map((row) => ({
      Год: row.year,
      'Период обучения': `${formatDate(row.start_date)} — ${formatDate(row.end_date)}`,
      Пользователи: row.users_count,
      Посещения: row.visits_count,
      Занятия: row.lessons_count,
    }));

  const workbook = XLSX.utils.book_new();

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows, {
    header: ['Год', 'Пользователи', 'Посещения', 'Занятия', 'Периодов обучения'],
  });
  summarySheet['!cols'] = autoWidth(summaryRows);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Годовые итоги');

  const periodsSheet = XLSX.utils.json_to_sheet(periodRows, {
    header: ['Год', 'Период обучения', 'Пользователи', 'Посещения', 'Занятия'],
  });
  periodsSheet['!cols'] = autoWidth(periodRows);
  XLSX.utils.book_append_sheet(workbook, periodsSheet, 'Периоды обучения');

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const filename = `kompyuternaya-azbuka-itogi-${stamp}.xlsx`;

  XLSX.writeFile(workbook, filename, { compression: true });
  return filename;
}
