export interface StatEntry {
  id: string;
  user_id: string;
  year: number;
  start_date: string;
  end_date: string;
  users_count: number;
  visits_count: number;
  lessons_count: number;
  created_at: string;
  updated_at: string;
}

export type StatInput = Pick<
  StatEntry,
  'year' | 'start_date' | 'end_date' | 'users_count' | 'visits_count' | 'lessons_count'
>;

export interface YearGroup {
  year: number;
  users: number;
  visits: number;
  lessons: number;
  periods: number;
  entries: StatEntry[];
}

export interface Profile {
  id: string;
  email: string;
  created_at: string;
}
