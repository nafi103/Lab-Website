import React, { useEffect, useState, useCallback } from 'react';
import DOMPurify from 'dompurify';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Star,
  Newspaper,
  Eye,
  Code2,
} from 'lucide-react';
import { newsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Admin/ui/ToastProvider';
import ConfirmModal from '../../components/Admin/ui/ConfirmModal';
import MediaUploadField from '../../components/Admin/ui/MediaUploadField';
import TagInput from '../../components/Admin/ui/TagInput';

const NEWS_CATEGORIES = [
  'Research',
  'Publication',
  'Event',
  'Award',
  'Conference',
  'Collaboration',
  'General',
];

const EMPTY_NEWS = {
  title: '',
  content: '',
  excerpt: '',
  category: 'Research',
  author: '',
  image: '',
  tags: [],
  publishDate: new Date().toISOString().slice(0, 10),
  featured: false,
  status: 'published',
  readTime: '',
};

const AdminNews = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_NEWS);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadNews = useCallback(async () => {
    try {
      setLoading(true);
      const data = await newsApi.list({
        includeDrafts: 'true',
        category: categoryFilter,
        status: statusFilter,
        search,
      });
      setArticles(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load news articles');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, search, toast]);

  useEffect(() => {
    const timer = setTimeout(loadNews, 200);
    return () => clearTimeout(timer);
  }, [loadNews]);

  const openCreate = () => {
    setEditingId(null);
    setPreviewMode(false);
    setForm({
      ...EMPTY_NEWS,
      author: user?.name || '',
      publishDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEdit = (article) => {
    setEditingId(article._id);
    setPreviewMode(false);
    setForm({
      ...EMPTY_NEWS,
      ...article,
      status: article.status || 'published',
      tags: article.tags || [],
      readTime: article.readTime ?? '',
      publishDate: article.publishDate
        ? new Date(article.publishDate).toISOString().slice(0, 10)
        : '',
    });
    setModalOpen(true);
  };

  const insertSnippet = (snippet) => {
    setForm((prev) => ({
      ...prev,
      content: prev.content ? `${prev.content}\n${snippet}` : snippet,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        readTime: form.readTime ? Number(form.readTime) : undefined,
      };
      if (editingId) {
        await newsApi.update(editingId, payload);
        toast.success('News article updated');
      } else {
        await newsApi.create(payload);
        toast.success(
          form.status === 'draft' ? 'Draft saved' : 'News article published'
        );
      }
      setModalOpen(false);
      loadNews();
    } catch (err) {
      toast.error(err.message || 'Failed to save news article');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (article) => {
    try {
      await newsApi.update(article._id, {
        ...article,
        status: article.status || 'published',
        featured: !article.featured,
      });
      toast.success(article.featured ? 'Unfeatured article' : 'Article featured');
      loadNews();
    } catch (err) {
      toast.error(err.message || 'Failed to update article');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await newsApi.remove(deleteTarget._id);
      toast.success('Article deleted');
      setDeleteTarget(null);
      loadNews();
    } catch (err) {
      toast.error(err.message || 'Failed to delete article');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">News & Announcements</h1>
          <p className="text-sm text-slate-400 mt-1">
            Write, draft, feature, and publish lab updates and events.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Write Article
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, excerpt, or tag..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-500"
        >
          <option value="all">All Categories</option>
          {NEWS_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
          {['all', 'published', 'draft'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition cursor-pointer ${
                statusFilter === st
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
          </div>
        ) : articles.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Newspaper className="w-10 h-10 text-slate-700 mx-auto mb-3" />
            <p className="text-sm text-slate-300 font-medium">No news articles found</p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Write Article&rdquo; to publish your first announcement.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Article</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Featured</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {articles.map((article) => (
                  <tr key={article._id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-5 max-w-md">
                      <div className="font-medium text-white line-clamp-1">{article.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        By {article.author} ·{' '}
                        {new Date(article.publishDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs">
                        {article.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          article.status === 'draft'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {article.status || 'published'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(article)}
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          article.featured
                            ? 'text-amber-400 bg-amber-500/15'
                            : 'text-slate-600 hover:text-amber-300 hover:bg-slate-800'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${article.featured ? 'fill-amber-400' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(article)}
                          className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(article)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit News Article' : 'Write News Article'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Article Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                  >
                    {NEWS_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Author *</label>
                  <input
                    required
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                  >
                    <option value="published">Published (Visible)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Publish Date</label>
                  <input
                    type="date"
                    value={form.publishDate}
                    onChange={(e) => setForm({ ...form, publishDate: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Read Time (minutes — auto-calculated if blank)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={form.readTime}
                    onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                    placeholder="Auto"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <MediaUploadField
                label="Cover Image"
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                folder="news"
              />

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Short Excerpt (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  placeholder="Brief preview summary shown on news cards..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>

              {/* Content Editor + Sanitized Preview */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-slate-300">
                    Article Content (HTML supported, sanitized safely) *
                  </label>
                  <div className="inline-flex rounded-lg bg-slate-950 border border-slate-800 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewMode(false)}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        !previewMode ? 'bg-slate-800 text-white' : 'text-slate-400'
                      }`}
                    >
                      <Code2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode(true)}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        previewMode ? 'bg-slate-800 text-white' : 'text-slate-400'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                  </div>
                </div>

                {!previewMode ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        ['Paragraph', '<p>Write paragraph here...</p>'],
                        ['Subheading', '<h3>Section Heading</h3>'],
                        ['Bold', '<strong>important text</strong>'],
                        ['Bullet List', '<ul>\n  <li>First point</li>\n  <li>Second point</li>\n</ul>'],
                        ['Link', '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Link text</a>'],
                      ].map(([label, snippet]) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => insertSnippet(snippet)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer"
                        >
                          + {label}
                        </button>
                      ))}
                    </div>
                    <textarea
                      required
                      rows={8}
                      value={form.content}
                      onChange={(e) => setForm({ ...form, content: e.target.value })}
                      placeholder="<p>Share the full details of this announcement...</p>"
                      className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-sky-500"
                    />
                  </>
                ) : (
                  <div
                    className="min-h-[200px] rounded-xl bg-slate-950 border border-slate-800 p-4 prose prose-invert prose-sm max-w-none text-slate-200 space-y-3"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(form.content || '<p><em>Nothing to preview yet.</em></p>'),
                    }}
                  />
                )}
              </div>

              <TagInput
                label="Tags"
                values={form.tags}
                onChange={(tags) => setForm({ ...form, tags })}
                placeholder="e.g. AI, Grant, BestPaper..."
              />

              <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.featured)}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 rounded accent-sky-500"
                />
                Feature this article at the top of News & Homepage
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : form.status === 'draft' ? 'Save Draft' : 'Publish Article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete News Article"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminNews;
