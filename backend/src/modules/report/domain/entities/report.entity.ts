export const REPORT_STATUSES = ['PENDING', 'RESOLVED', 'REJECTED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Something a user says is wrong with a movie or an episode. */
export interface Report {
  id: string;
  userId: string;
  movieId: string;
  episodeId: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type NewReport = Pick<Report, 'userId' | 'movieId' | 'reason'> & { episodeId?: string; details?: string };

/** As the admin list shows it. */
export interface ReportDetails extends Report {
  user: { id: string; name: string | null; email: string | null };
  movie: { id: string; title: string };
}
