import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function DepartmentLeaderboardPage() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [individualLeaderboard, setIndividualLeaderboard] = useState([]);
  const [teamChallenge, setTeamChallenge] = useState(null);
  const [tab, setTab] = useState('departments'); // 'departments' | 'individuals'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadLeaderboard() {
    try {
      const { data } = await api.get('/analytics/leaderboard');
      setLeaderboard(data.leaderboard || []);
      setIndividualLeaderboard(data.individualLeaderboard || []);
      setTeamChallenge(data.teamChallenge || null);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load department leaderboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLeaderboard();
    const intervalId = window.setInterval(loadLeaderboard, 15000);
    return () => window.clearInterval(intervalId);
  }, []);

  if (loading) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-300">Loading security standings…</div>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Collaborative Gamification</p>
          <h1 className="mt-1 text-3xl font-bold">Security Standings & Leaderboard</h1>
          <p className="mt-1 text-sm text-slate-400">Live rankings updated automatically whenever points are earned across quizzes, simulations, daily challenges, and reports.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setTab('departments')}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'departments' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Department Rankings
            </button>
            <button
              type="button"
              onClick={() => setTab('individuals')}
              className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'individuals' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Employee Standings
            </button>
          </div>
          <button
            type="button"
            onClick={loadLeaderboard}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-slate-800"
          >
            ↻ Refresh
          </button>
        </div>
      </header>

      {error && <div className="rounded-lg border border-rose-800 bg-rose-950/30 p-4 text-rose-300">{error}</div>}

      {/* Team Challenge Banner */}
      {teamChallenge && (
        <article className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-slate-900 to-cyan-500/10 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="rounded bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
                Monthly Team Challenge
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-100">{teamChallenge.title}</h2>
              <p className="mt-1 text-xs text-slate-300">{teamChallenge.description}</p>
            </div>
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-4 py-2 text-center">
              <p className="text-[11px] text-slate-400">Goal Target</p>
              <p className="text-xl font-black text-cyan-400">{teamChallenge.targetCount} pts</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {teamChallenge.challengers?.map((challenger, idx) => (
              <div key={idx} className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-200">{challenger.name}</span>
                  <span className="font-bold text-cyan-300">{challenger.reportedCount} pts</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-emerald-500 rounded-full transition-all"
                    style={{ width: `${challenger.progressPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 text-right">{challenger.progressPercent}% of target</p>
              </div>
            ))}
          </div>
        </article>
      )}

      {tab === 'departments' ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-200">Department Rankings</h2>
            <span className="text-xs text-slate-400">Live total points earned across teams</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Employees</th>
                  <th className="px-5 py-3.5">Safe Report Rate</th>
                  <th className="px-5 py-3.5">Avg Points / Member</th>
                  <th className="px-5 py-3.5 text-right">Total Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {leaderboard.map((dept, idx) => (
                  <tr key={dept.departmentId} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-4 font-bold">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : <span className="font-mono text-slate-500">#{idx + 1}</span>}
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-100">{dept.departmentName}</td>
                    <td className="px-5 py-4 text-slate-400">{dept.employeeCount} active</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${dept.reportRatePercent}%` }} />
                        </div>
                        <span className="text-xs font-bold text-emerald-400">{dept.reportRatePercent}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono text-cyan-300">{dept.avgPoints} pts</td>
                    <td className="px-5 py-4 text-right font-black text-slate-100 text-base">
                      {dept.totalPoints} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-200">Individual Security Standings</h2>
            <span className="text-xs text-slate-400">Updated live as points are earned</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Level</th>
                  <th className="px-5 py-3.5">Streak</th>
                  <th className="px-5 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {individualLeaderboard.map((member, idx) => {
                  const isSelf = String(member.userId) === String(user?.id);
                  return (
                    <tr key={member.userId} className={isSelf ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'}>
                      <td className="px-5 py-3.5 font-bold">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : <span className="font-mono text-slate-500">#{idx + 1}</span>}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-100">
                        {member.name} {isSelf && <span className="ml-1 text-xs text-cyan-400">(You)</span>}
                        {member.isSecurityChampion && <span className="ml-2 text-xs text-amber-300">⭐ Champion</span>}
                      </td>
                      <td className="px-5 py-3.5 text-slate-400">{member.departmentName}</td>
                      <td className="px-5 py-3.5 text-cyan-300">{member.level}</td>
                      <td className="px-5 py-3.5 text-amber-300">🔥 {member.streak}d</td>
                      <td className="px-5 py-3.5 text-right font-black text-emerald-400">{member.points} pts</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
