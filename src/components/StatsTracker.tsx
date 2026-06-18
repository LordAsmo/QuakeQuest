import { useEffect, useMemo, useRef, useState } from 'react';
import type { RunResult } from '../game/types';
import { lsGetJson, lsSetJson } from '../utils/storage';

export interface PlayerStats {
  totalRuns: number;
  successfulRuns: number;
  totalPlayTime: number;
  bestScore: number;
  bestGrade: string;
  totalNPCsRescued: number;
  totalItemsCollected: number;
  totalFirstAidUsed: number;
  totalCoverTaken: number;
  fastestEvacuation: number | null;
  averageRisk: number;
  streakCurrent: number;
  streakBest: number;
  lastPlayed: number;
  processedRuns: string[];
}

interface StatsTrackerProps {
  result?: RunResult;
  playTime?: number;
}

const DEFAULT_STATS: PlayerStats = {
  totalRuns: 0,
  successfulRuns: 0,
  totalPlayTime: 0,
  bestScore: 0,
  bestGrade: 'F',
  totalNPCsRescued: 0,
  totalItemsCollected: 0,
  totalFirstAidUsed: 0,
  totalCoverTaken: 0,
  fastestEvacuation: null,
  averageRisk: 0,
  streakCurrent: 0,
  streakBest: 0,
  lastPlayed: 0,
  processedRuns: []
};

const GRADE_ORDER = ['F', 'D', 'C', 'B', 'A', 'A+'];

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function getBetterGrade(current: string, next: string): string {
  const currentIndex = GRADE_ORDER.indexOf(current);
  const nextIndex = GRADE_ORDER.indexOf(next);
  if (nextIndex === -1) return currentIndex === -1 ? 'F' : current;
  if (currentIndex === -1) return next;
  return nextIndex > currentIndex ? next : current;
}

function sanitizeStats(raw: Partial<PlayerStats> | null): PlayerStats {
  if (!raw) return DEFAULT_STATS;

  const totalRuns = Math.floor(safeNumber(raw.totalRuns));
  const successfulRuns = Math.min(Math.floor(safeNumber(raw.successfulRuns)), totalRuns);
  const totalPlayTime = safeNumber(raw.totalPlayTime);
  const fastestEvacuation = safeNumber(raw.fastestEvacuation, 0) > 0 ? safeNumber(raw.fastestEvacuation) : null;

  return {
    ...DEFAULT_STATS,
    totalRuns,
    successfulRuns,
    totalPlayTime,
    bestScore: Math.min(safeNumber(raw.bestScore), 100),
    bestGrade: GRADE_ORDER.includes(raw.bestGrade ?? '') ? raw.bestGrade! : 'F',
    totalNPCsRescued: Math.floor(safeNumber(raw.totalNPCsRescued)),
    totalItemsCollected: Math.floor(safeNumber(raw.totalItemsCollected)),
    totalFirstAidUsed: Math.floor(safeNumber(raw.totalFirstAidUsed)),
    totalCoverTaken: Math.floor(safeNumber(raw.totalCoverTaken)),
    fastestEvacuation,
    averageRisk: Math.min(safeNumber(raw.averageRisk), 100),
    streakCurrent: Math.floor(safeNumber(raw.streakCurrent)),
    streakBest: Math.floor(safeNumber(raw.streakBest)),
    lastPlayed: safeNumber(raw.lastPlayed),
    processedRuns: Array.isArray(raw.processedRuns) ? raw.processedRuns.filter(Boolean).slice(-25) : []
  };
}

function makeRunSignature(result: RunResult, playTime: number): string {
  const eventTail = result.events.slice(-8).map(event => `${event.type}:${'t' in event ? Math.round(event.t * 10) : ''}`).join('|');
  return [
    Math.round(result.endedAt * 10),
    Math.round(playTime * 10),
    result.outcome,
    result.score.total,
    result.score.grade,
    Math.round(result.finalRisk * 10),
    result.rescuedCount,
    result.inventory.join(','),
    result.events.length,
    eventTail
  ].join('::');
}

function addResultToStats(current: PlayerStats, result: RunResult, playTime: number): PlayerStats {
  const runTime = safeNumber(playTime) || safeNumber(result.endedAt);
  const firstAidUsed = result.events.filter(e => e.type === 'FIRST_AID_USED').length;
  const coverTaken = result.events.filter(e => e.type === 'TOOK_COVER').length;
  const totalRuns = current.totalRuns + 1;
  const streakCurrent = result.outcome === 'success' ? current.streakCurrent + 1 : 0;
  const runSignature = makeRunSignature(result, runTime);

  return {
    ...current,
    totalRuns,
    successfulRuns: current.successfulRuns + (result.outcome === 'success' ? 1 : 0),
    totalPlayTime: current.totalPlayTime + runTime,
    bestScore: Math.max(current.bestScore, result.score.total),
    bestGrade: getBetterGrade(current.bestGrade, result.score.grade),
    totalNPCsRescued: current.totalNPCsRescued + result.rescuedCount,
    totalItemsCollected: current.totalItemsCollected + result.inventory.length,
    totalFirstAidUsed: current.totalFirstAidUsed + firstAidUsed,
    totalCoverTaken: current.totalCoverTaken + coverTaken,
    fastestEvacuation: result.outcome === 'success'
      ? current.fastestEvacuation === null
        ? runTime
        : Math.min(current.fastestEvacuation, runTime)
      : current.fastestEvacuation,
    averageRisk: ((current.averageRisk * current.totalRuns) + result.finalRisk) / totalRuns,
    streakCurrent,
    streakBest: Math.max(current.streakBest, streakCurrent),
    lastPlayed: Date.now(),
    processedRuns: [...current.processedRuns, runSignature].slice(-25)
  };
}

function loadStats(): PlayerStats {
  const saved = sanitizeStats(lsGetJson<Partial<PlayerStats>>('stats'));

  // Old broken versions could save impossible numbers after the Results page re-rendered in a loop.
  // Keep normal saved stats, but repair clearly corrupted values instead of showing fake default numbers.
  if (saved.totalRuns > 1000 || saved.totalPlayTime > 60 * 60 * 24 * 7 || saved.averageRisk > 100) {
    lsSetJson('stats', DEFAULT_STATS);
    return DEFAULT_STATS;
  }

  return saved;
}

export default function StatsTracker({ result, playTime }: StatsTrackerProps) {
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const handledRunRef = useRef<string | null>(null);

  const runTime = useMemo(() => {
    if (!result) return 0;
    return safeNumber(playTime) || safeNumber(result.endedAt);
  }, [playTime, result]);

  // Save one completed run only once. Do not depend on `stats`, or React will keep
  // adding the same result again every time the state updates.
  useEffect(() => {
    if (!result) return;

    const runSignature = makeRunSignature(result, runTime);
    if (handledRunRef.current === runSignature) return;

    setStats(previous => {
      const current = sanitizeStats(previous);
      if (current.processedRuns.includes(runSignature)) return current;

      const updated = addResultToStats(current, result, runTime);
      lsSetJson('stats', updated);
      handledRunRef.current = runSignature;
      return updated;
    });
  }, [result, runTime]);

  const resetStats = () => {
    lsSetJson('stats', DEFAULT_STATS);
    setStats(DEFAULT_STATS);
    handledRunRef.current = null;
  };

  const successRate = stats.totalRuns > 0 ? (stats.successfulRuns / stats.totalRuns) * 100 : 0;

  const formatTime = (seconds: number): string => {
    const safeSeconds = Math.max(0, Math.floor(safeNumber(seconds)));
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const secs = safeSeconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  };

  const getPerformanceLevel = (): { level: string; color: string; description: string } => {
    if (stats.totalRuns === 0) return { level: 'New', color: '#6b7280', description: 'Finish a scenario to build your performance record' };
    if (successRate >= 90) return { level: 'Expert', color: '#f59e0b', description: 'Earthquake safety master' };
    if (successRate >= 75) return { level: 'Advanced', color: '#8b5cf6', description: 'Highly skilled survivor' };
    if (successRate >= 50) return { level: 'Intermediate', color: '#3b82f6', description: 'Competent responder' };
    if (successRate >= 25) return { level: 'Beginner', color: '#10b981', description: 'Learning the basics' };
    return { level: 'Novice', color: '#6b7280', description: 'Just getting started' };
  };

  const performance = getPerformanceLevel();

  return (
    <div className="stats-tracker">
      <div className="stats-header">
        <h3>Your Performance</h3>
        <div className="stats-header-actions">
          <div className="performance-badge" style={{ backgroundColor: performance.color }}>
            {performance.level}
          </div>
          <button type="button" className="stats-reset-btn" onClick={resetStats}>Reset</button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><div className="stat-value">{stats.totalRuns}</div><div className="stat-label">Total Runs</div></div>
        <div className="stat-card"><div className="stat-value">{successRate.toFixed(1)}%</div><div className="stat-label">Success Rate</div></div>
        <div className="stat-card"><div className="stat-value">{stats.bestGrade}</div><div className="stat-label">Best Grade</div></div>
        <div className="stat-card"><div className="stat-value">{stats.streakBest}</div><div className="stat-label">Best Streak</div></div>
        <div className="stat-card"><div className="stat-value">{stats.totalNPCsRescued}</div><div className="stat-label">NPCs Rescued</div></div>
        <div className="stat-card"><div className="stat-value">{stats.fastestEvacuation === null ? '--' : formatTime(stats.fastestEvacuation)}</div><div className="stat-label">Fastest Evacuation</div></div>
        <div className="stat-card"><div className="stat-value">{formatTime(stats.totalPlayTime)}</div><div className="stat-label">Total Play Time</div></div>
        <div className="stat-card"><div className="stat-value">{stats.totalRuns === 0 ? '--' : stats.averageRisk.toFixed(1)}</div><div className="stat-label">Avg Risk Level</div></div>
      </div>

      <div className="performance-description"><span>{performance.description}</span></div>

      <style>{`
        .stats-tracker {
          background: linear-gradient(180deg, rgba(15, 23, 42, 0.88), rgba(2, 6, 23, 0.9));
          border: 1px solid rgba(148, 163, 184, 0.14);
          border-radius: 20px;
          padding: 20px;
          margin-top: 18px;
        }
        .stats-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
        .stats-header h3 { margin: 0; color: #f8fafc; font-size: 18px; }
        .stats-header-actions { display: flex; align-items: center; gap: 8px; }
        .performance-badge { padding: 4px 12px; border-radius: 999px; color: white; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
        .stats-reset-btn { border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255,255,255,0.06); color: rgba(226,232,240,0.82); border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 700; cursor: pointer; }
        .stats-reset-btn:hover { background: rgba(255,255,255,0.11); color: #fff; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin-bottom: 12px; }
        .stat-card { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(148, 163, 184, 0.1); border-radius: 12px; padding: 12px; text-align: center; }
        .stat-value { font-size: 20px; font-weight: 700; color: #f8fafc; margin-bottom: 4px; }
        .stat-label { font-size: 11px; color: rgba(226, 232, 240, 0.7); text-transform: uppercase; letter-spacing: 0.05em; }
        .performance-description { text-align: center; font-size: 12px; color: rgba(226, 232, 240, 0.8); font-style: italic; }
        @media (max-width: 640px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } .stats-header { align-items: flex-start; } .stats-header-actions { flex-wrap: wrap; justify-content: flex-end; } }
      `}</style>
    </div>
  );
}
