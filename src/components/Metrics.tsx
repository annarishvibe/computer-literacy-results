import { formatNumber } from '../lib/format';
import { LessonsIcon, UsersIcon, VisitsIcon } from './Icons';

interface MetricProps {
  label: string;
  value: number;
  tone?: 'users' | 'visits' | 'lessons';
  compact?: boolean;
}

const TONES = {
  users: { icon: UsersIcon, color: 'text-brand-700', bg: 'bg-brand-200/60' },
  visits: { icon: VisitsIcon, color: 'text-sky-700', bg: 'bg-sky-200/60' },
  lessons: { icon: LessonsIcon, color: 'text-indigo-700', bg: 'bg-indigo-200/55' },
} as const;

export function Metric({ label, value, tone = 'users', compact = false }: MetricProps) {
  const config = TONES[tone];
  const Icon = config.icon;
  return (
    <div className="metric-card flex items-center justify-between gap-3 sm:block">
      <div className="flex min-w-0 items-center gap-2">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${config.bg} ${config.color}`}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-[11px] font-semibold uppercase leading-tight tracking-[0.05em] text-ink/75 sm:text-[11px] sm:tracking-[0.06em]">
          {label}
        </span>
      </div>
      <p className={`font-semibold tracking-tight text-ink sm:mt-2 ${compact ? 'text-[22px]' : 'text-[24px] sm:text-[26px] md:text-[30px]'}`}>
        {formatNumber(value)}
      </p>
    </div>
  );
}

export function MetricGrid({
  users,
  visits,
  lessons,
  compact = false,
}: {
  users: number;
  visits: number;
  lessons: number;
  compact?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
      <Metric label="Пользователи" value={users} tone="users" compact={compact} />
      <Metric label="Посещения" value={visits} tone="visits" compact={compact} />
      <Metric label="Занятия" value={lessons} tone="lessons" compact={compact} />
    </div>
  );
}
