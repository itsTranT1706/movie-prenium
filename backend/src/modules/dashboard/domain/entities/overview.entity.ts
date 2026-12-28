export interface Totals {
  views: number;
  movies: number;
  users: number;
  averageWatchSeconds: number;
}

export interface NewUser {
  name: string | null;
  email: string | null;
  createdAt: Date;
}

export interface JobRun {
  jobName: string;
  status: string;
  startedAt: Date;
  completedAt: Date | null;
}
