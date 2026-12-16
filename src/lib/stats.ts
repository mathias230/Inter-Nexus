import type { PlayerCareerAggregates } from '@/types/database';

export interface StatRowForAggregation {
  player_id?: string;
  rating: number | null;
  pass_accuracy: number;
  goals: number;
  assists: number;
  shots: number;
  dribbles: number;
  tackles: number;
  interceptions: number;
  saves: number;
  yellow_cards: number;
  red_cards: number;
  is_mvp: boolean;
}

export function aggregatePlayerStats(
  rows: StatRowForAggregation[]
): PlayerCareerAggregates {
  if (!rows.length) {
    return {
      matchesPlayed: 0,
      avgRating: 0,
      totalGoals: 0,
      totalAssists: 0,
      totalShots: 0,
      avgPassAccuracy: 0,
      totalDribbles: 0,
      totalTackles: 0,
      totalInterceptions: 0,
      totalSaves: 0,
      totalYellowCards: 0,
      totalRedCards: 0,
      mvpCount: 0,
    };
  }

  let ratingSum = 0;
  let ratingCount = 0;
  let passAccSum = 0;
  let passAccCount = 0;
  let totalGoals = 0;
  let totalAssists = 0;
  let totalShots = 0;
  let totalDribbles = 0;
  let totalTackles = 0;
  let totalInterceptions = 0;
  let totalSaves = 0;
  let totalYellowCards = 0;
  let totalRedCards = 0;
  let mvpCount = 0;

  for (const r of rows) {
    if (typeof r.rating === 'number' && r.rating > 0) {
      ratingSum += Number(r.rating);
      ratingCount += 1;
    }
    if (typeof r.pass_accuracy === 'number' && r.pass_accuracy > 0) {
      passAccSum += Number(r.pass_accuracy);
      passAccCount += 1;
    }
    totalGoals += r.goals || 0;
    totalAssists += r.assists || 0;
    totalShots += r.shots || 0;
    totalDribbles += r.dribbles || 0;
    totalTackles += r.tackles || 0;
    totalInterceptions += r.interceptions || 0;
    totalSaves += r.saves || 0;
    totalYellowCards += r.yellow_cards || 0;
    totalRedCards += r.red_cards || 0;
    if (r.is_mvp) mvpCount += 1;
  }

  return {
    matchesPlayed: rows.length,
    avgRating: ratingCount ? Number((ratingSum / ratingCount).toFixed(2)) : 0,
    totalGoals,
    totalAssists,
    totalShots,
    avgPassAccuracy: passAccCount
      ? Number((passAccSum / passAccCount).toFixed(1))
      : 0,
    totalDribbles,
    totalTackles,
    totalInterceptions,
    totalSaves,
    totalYellowCards,
    totalRedCards,
    mvpCount,
  };
}
