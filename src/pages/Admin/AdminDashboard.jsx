import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Newspaper,
  Quote,
  Plus,
  Settings,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { peopleApi, publicationsApi, newsApi } from '../../services/api';

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    people: [],
    publications: [],
    news: [],
    pubStats: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    async function loadOverview() {
      try {
        setLoading(true);
        const [people, publications, news, pubStats] = await Promise.all([
          peopleApi.list({}, controller.signal),
          publicationsApi.list({}, controller.signal),
          newsApi.list({ includeDrafts: 'true' }, controller.signal),
          publicationsApi.stats(controller.signal),
        ]);
        setData({ people, publications, news, pubStats });
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load dashboard overview');
        }
      } finally {
        setLoading(false);
      }
    }
    loadOverview();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-6 flex items-center gap-3 text-rose-300">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const activePeople = data.people.filter((p) => p.status !== 'alumni').length;
  const alumniCount = data.people.filter((p) => p.status === 'alumni').length;
  const draftNews = data.news.filter((n) => n.status === 'draft').length;
  const totalCitations = data.pubStats?.summary?.totalCitations ?? 0;
  const byYear = (data.pubStats?.byYear || []).slice(0, 6);
  const maxYearCount = Math.max(1, ...byYear.map((y) => y.count));

  const statCards = [
    {
      label: 'Team Members',
      value: data.people.length,
      sub: `${activePeople} active · ${alumniCount} alumni`,
      icon: Users,
      color: 'from-sky-500/20 to-cyan-500/10 border-sky-500/30 text-sky-300',
      to: '/admin/people',
    },
    {
      label: 'Publications',
      value: data.publications.length,
      sub: `${data.pubStats?.summary?.yearsActive || 0} active years`,
      icon: BookOpen,
      color: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/30 text-violet-300',
      to: '/admin/publications',
    },
    {
      label: 'Total Citations',
      value: totalCitations.toLocaleString(),
      sub: 'Across indexed papers',
      icon: Quote,
      color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300',
      to: '/admin/publications',
    },
    {
      label: 'News Articles',
      value: data.news.length,
      sub: `${data.news.length - draftNews} published · ${draftNews} drafts`,
      icon: Newspaper,
      color: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300',
      to: '/admin/news',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage lab members, research output, news articles, and site content dynamically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/people"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition"
          >
            <Plus className="w-4 h-4" /> Add Member
          </Link>
          <Link
            to="/admin/publications"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            <Plus className="w-4 h-4" /> Add Publication
          </Link>
          <Link
            to="/admin/news"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            <Plus className="w-4 h-4" /> Write News
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 p-5 transition"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  {card.label}
                </span>
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br border flex items-center justify-center ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-bold text-white">{card.value}</div>
              <div className="mt-1 text-xs text-slate-400 flex items-center justify-between">
                <span>{card.sub}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-sky-400 group-hover:translate-x-0.5 transition" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Publications by Year */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-white">Publications by Year</h2>
              <p className="text-xs text-slate-400">Recent research output timeline</p>
            </div>
            <Link to="/admin/publications" className="text-xs text-sky-400 hover:underline">
              Manage all
            </Link>
          </div>

          {byYear.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No publications added yet.</p>
          ) : (
            <div className="space-y-3">
              {byYear.map((row) => (
                <div key={row._id} className="flex items-center gap-4">
                  <span className="w-12 text-sm font-semibold text-slate-300">{row._id}</span>
                  <div className="flex-1 h-7 bg-slate-950 rounded-lg overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-violet-500 rounded-lg flex items-center justify-end pr-2.5 text-xs font-semibold text-white transition-all"
                      style={{ width: `${Math.max(12, (row.count / maxYearCount) * 100)}%` }}
                    >
                      {row.count}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Site Settings Card + Recent News */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/60 border border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <Settings className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Lab Content & Branding</h2>
                <p className="text-xs text-slate-400">Banner, About, Contact & Footer</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Update your lab name, homepage banner, research areas, facilities, contact details, and social links without editing code.
            </p>
            <Link
              to="/admin/settings"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white transition"
            >
              Open Site Settings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">Latest News</h2>
              <Link to="/admin/news" className="text-xs text-sky-400 hover:underline">
                View all
              </Link>
            </div>

            {data.news.length === 0 ? (
              <p className="text-xs text-slate-500">No articles yet.</p>
            ) : (
              <div className="space-y-3">
                {data.news.slice(0, 4).map((item) => (
                  <div
                    key={item._id}
                    className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800/80 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-200 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {item.category} · {new Date(item.publishDate).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] px-2 py-0.5 rounded-md font-medium ${
                        item.status === 'draft'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {item.status || 'published'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
