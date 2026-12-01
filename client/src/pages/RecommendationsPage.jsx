import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const PLATFORM_BADGES = {
  YouTube: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  LinkedIn: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  'X / Twitter': 'border-slate-500/40 bg-slate-800 text-slate-200',
  Instagram: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  'Security Blog': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
};

export default function RecommendationsPage() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [mediaRecommendations, setMediaRecommendations] = useState([]);
  const [riskTier, setRiskTier] = useState('LOW');
  const [weakAreas, setWeakAreas] = useState([]);
  const [mediaFilter, setMediaFilter] = useState('ALL'); // 'ALL' | 'VIDEO' | 'SOCIAL' | 'BLOG'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get(`/recommendations/${user.id}`);
        setRecommendations(data.recommendations || []);
        setMediaRecommendations(data.mediaRecommendations || []);
        setRiskTier(data.riskTier || 'LOW');
        setWeakAreas(data.weakAreas || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load recommendations.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user.id]);

  if (loading) return <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-300">Loading AI recommendations…</div>;
  if (error) return <div className="rounded-xl border border-rose-800 bg-rose-950/30 p-5 text-rose-200">{error}</div>;

  const filteredMedia = mediaFilter === 'ALL'
    ? mediaRecommendations
    : mediaRecommendations.filter((item) => item.type === mediaFilter);

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">AI Recommendation Engine</p>
          <h1 className="mt-2 text-3xl font-bold">Personalized training, videos & blogs</h1>
          <p className="mt-1 text-sm text-slate-400">
            AI analyzes your risk profile, quiz scores, and simulation responses to recommend internal modules, YouTube videos, social feeds, and security blogs.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-right">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Your Current Risk Tier</p>
          <p className={`text-lg font-bold ${
            riskTier === 'HIGH' ? 'text-rose-400' : riskTier === 'MEDIUM' ? 'text-amber-400' : 'text-emerald-400'
          }`}>
            {riskTier}
          </p>
        </div>
      </section>

      {weakAreas.length > 0 && (
        <section className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">AI Focus Areas Detected:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {weakAreas.map((area) => (
              <span key={area} className="rounded-full border border-cyan-500/30 bg-slate-900 px-3 py-1 text-xs font-medium text-cyan-200">
                {area.replaceAll('_', ' ')}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Internal Modules */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-100">Internal Platform Training Plan</h2>
        {recommendations.length ? recommendations.map((item, index) => (
          <article key={`${item.moduleId || item.title}-${index}`} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-cyan-400">Priority {item.priority || index + 1}</p>
                <h3 className="mt-2 text-xl font-semibold">{item.title}</h3>
              </div>
              <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-200">{item.priority || 'Medium'}</span>
            </div>
            <p className="mt-3 text-slate-300">{item.reason}</p>
          </article>
        )) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-300">No personalized module recommendations are available yet.</div>
        )}
      </section>

      {/* AI Video, Social Media & Blog Recommendations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-100">AI Curated Videos, Social Media & Blogs</h2>
            <p className="text-xs text-slate-400 mt-0.5">External learning resources across YouTube, LinkedIn, Instagram, X, and cybersecurity blogs.</p>
          </div>
          <div className="flex flex-wrap rounded-lg border border-slate-700 bg-slate-900 p-1 gap-1">
            {[
              ['ALL', 'All Platforms'],
              ['VIDEO', 'YouTube Videos'],
              ['SOCIAL', 'Social Media'],
              ['BLOG', 'Security Blogs']
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMediaFilter(key)}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mediaFilter === key ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredMedia.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PLATFORM_BADGES[item.platform] || 'border-slate-700 text-slate-300'}`}>
                    {item.platform} · {item.type}
                  </span>
                  <span className="text-xs text-slate-400">{item.durationOrReadTime}</span>
                </div>
                <h3 className="text-base font-bold text-slate-100 leading-snug">{item.title}</h3>
                <p className="text-xs text-slate-400">By {item.creator}</p>
                <p className="text-sm text-slate-300 leading-relaxed">{item.summary}</p>
                <div className="rounded-lg border border-cyan-500/20 bg-slate-950/70 p-2.5 text-xs text-cyan-200">
                  <strong>AI Match:</strong> {item.aiReason}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className={`text-[11px] font-bold uppercase ${
                  item.priority === 'HIGH' ? 'text-rose-400' : item.priority === 'MEDIUM' ? 'text-amber-300' : 'text-emerald-400'
                }`}>
                  {item.priority} Relevance
                </span>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
                >
                  {item.type === 'BLOG' ? 'Read Blog ↗' : 'Watch / View ↗'}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
