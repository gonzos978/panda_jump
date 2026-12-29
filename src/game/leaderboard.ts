import { HAS_ONLINE_LEADERBOARD } from './platform'
export interface GlobalLeaderboardEntry { name: string; score: number }
export async function submitScore(name: string, score: number) {
  if (!HAS_ONLINE_LEADERBOARD) return
  const firebase = await import('./firebaseLeaderboard')
  return firebase.submitScore(name, score)
}
export async function fetchTopScores(max = 10): Promise<GlobalLeaderboardEntry[]> {
  if (!HAS_ONLINE_LEADERBOARD) return []
  const firebase = await import('./firebaseLeaderboard')
  return firebase.fetchTopScores(max)
}
