import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Star,
  Sparkles,
  BookOpen,
  UserCheck,
} from 'lucide-react';
import { publicationsApi, peopleApi, fetchMetadataByDoi } from '../../services/api';
import { useToast } from '../../components/Admin/ui/ToastProvider';
import ConfirmModal from '../../components/Admin/ui/ConfirmModal';
import MediaUploadField from '../../components/Admin/ui/MediaUploadField';
import TagInput from '../../components/Admin/ui/TagInput';

const PUBLICATION_TYPES = [
  'Journal Article',
  'Conference Paper',
  'Research Article',
  'Review Article',
  'Book Chapter',
  'Preprint',
];

const EMPTY_PUBLICATION = {
  title: '',
  authors: [{ name: '', isLabMember: true }],
  journal: '',
  year: new Date().getFullYear(),
  volume: '',
  issue: '',
  pages: '',
  doi: '',
  pdfUrl: '',
  codeUrl: '',
  type: 'Journal Article',
  abstract: '',
  laySummary: '',
  keywords: [],
  imageUrl: '',
  isHighlighted: false,
  citationCount: 0,
};

const AdminPublications = () => {
  const toast = useToast();
  const [publications, setPublications] = useState([]);
  const [labPeople, setLabPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PUBLICATION);
  const [saving, setSaving] = useState(false);
  const [fetchingDoi, setFetchingDoi] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPublications = useCallback(async () => {
    try {
      setLoading(true);
      const data = await publicationsApi.list({ type: typeFilter, search });
      setPublications(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load publications');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search, toast]);

  useEffect(() => {
    const timer = setTimeout(loadPublications, 200);
    return () => clearTimeout(timer);
  }, [loadPublications]);

  useEffect(() => {
    peopleApi
      .list()
      .then((list) => setLabPeople(list || []))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PUBLICATION,
      year: new Date().getFullYear(),
      authors: [{ name: '', isLabMember: true }],
    });
    setModalOpen(true);
  };

  const openEdit = (pub) => {
    setEditingId(pub._id);
    setForm({
      ...EMPTY_PUBLICATION,
      ...pub,
      authors:
        pub.authors && pub.authors.length > 0
          ? pub.authors.map((a) => ({
              name: a.name || '',
              isLabMember: Boolean(a.isLabMember),
              personId: a.personId || '',
            }))
          : [{ name: '', isLabMember: true }],
      keywords: pub.keywords || [],
      citationCount: pub.citationCount ?? 0,
    });
    setModalOpen(true);
  };

  const handleDoiAutofill = async () => {
    if (!form.doi?.trim()) {
      toast.info('Enter a DOI first (e.g. 10.1038/s41586-020-2649-2)');
      return;
    }
    setFetchingDoi(true);
    try {
      const meta = await fetchMetadataByDoi(form.doi);
      const labNamesLower = new Set(labPeople.map((p) => p.name.toLowerCase().trim()));
      const enrichedAuthors =
        meta.authors.length > 0
          ? meta.authors.map((a) => ({
              ...a,
              isLabMember: labNamesLower.has(a.name.toLowerCase().trim()),
            }))
          : form.authors;

      setForm((prev) => ({
        ...prev,
        ...meta,
        authors: enrichedAuthors,
      }));
      toast.success('Metadata autofilled from Crossref!');
    } catch (err) {
      toast.error(err.message || 'Could not fetch DOI metadata');
    } finally {
      setFetchingDoi(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanedAuthors = form.authors
      .filter((a) => a.name.trim())
      .map((a) => ({
        name: a.name.trim(),
        isLabMember: Boolean(a.isLabMember),
        ...(a.personId ? { personId: a.personId } : {}),
      }));

    if (cleanedAuthors.length === 0) {
      toast.error('Please add at least one author.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        year: Number(form.year),
        citationCount: Number(form.citationCount) || 0,
        authors: cleanedAuthors,
      };
      if (editingId) {
        await publicationsApi.update(editingId, payload);
        toast.success('Publication updated');
      } else {
        await publicationsApi.create(payload);
        toast.success('Publication added');
      }
      setModalOpen(false);
      loadPublications();
    } catch (err) {
      toast.error(err.message || 'Failed to save publication');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHighlight = async (pub) => {
    try {
      await publicationsApi.update(pub._id, {
        ...pub,
        isHighlighted: !pub.isHighlighted,
      });
      toast.success(pub.isHighlighted ? 'Removed from featured' : 'Marked as featured');
      loadPublications();
    } catch (err) {
      toast.error(err.message || 'Failed to update highlight status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await publicationsApi.remove(deleteTarget._id);
      toast.success('Publication deleted');
      setDeleteTarget(null);
      loadPublications();
    } catch (err) {
      toast.error(err.message || 'Failed to delete publication');
    } finally {
      setDeleting(false);
    }
  };

  const updateAuthor = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      authors: prev.authors.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    }));
  };

  const addLabMemberAsAuthor = (personId) => {
    const member = labPeople.find((p) => p._id === personId);
    if (!member) return;
    setForm((prev) => ({
      ...prev,
      authors: [
        ...prev.authors.filter((a) => a.name.trim()),
        { name: member.name, isLabMember: true, personId: member._id },
      ],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Publications Manager</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage papers, preprints, DOI metadata, and highlighted research.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Publication
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, journal, DOI, or keyword..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-500"
        >
          <option value="all">All Types</option>
          {PUBLICATION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
          </div>
        ) : publications.length === 0 ? (
          <div className="py-16 text-center px-4">
            <BookOpen className="w-10 h-10 text-slate-700 mx-auto mb-3" />
            <p className="text-sm text-slate-300 font-medium">No publications found</p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Add Publication&rdquo; or use DOI autofill to add papers quickly.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Paper</th>
                  <th className="py-3.5 px-4">Type / Year</th>
                  <th className="py-3.5 px-4">Citations</th>
                  <th className="py-3.5 px-4 text-center">Featured</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {publications.map((pub) => (
                  <tr key={pub._id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-5 max-w-md">
                      <div className="font-medium text-white line-clamp-2">{pub.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5 truncate">
                        {pub.journal}
                        {pub.doi ? ` · DOI: ${pub.doi}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs">
                        {pub.type}
                      </span>
                      <div className="text-xs text-slate-400 mt-1">{pub.year}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">{pub.citationCount ?? 0}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleHighlight(pub)}
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          pub.isHighlighted
                            ? 'text-amber-400 bg-amber-500/15'
                            : 'text-slate-600 hover:text-amber-300 hover:bg-slate-800'
                        }`}
                        title={pub.isHighlighted ? 'Featured on homepage' : 'Mark as featured'}
                      >
                        <Star className={`w-4 h-4 ${pub.isHighlighted ? 'fill-amber-400' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(pub)}
                          className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(pub)}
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
                {editingId ? 'Edit Publication' : 'Add Publication'}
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
              {/* DOI Autofill Banner */}
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/25 p-4 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
                  DOI & Crossref Auto-Fill (Optional)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={form.doi}
                    onChange={(e) => setForm({ ...form, doi: e.target.value })}
                    placeholder="e.g. 10.1038/s41586-020-2649-2"
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={handleDoiAutofill}
                    disabled={fetchingDoi}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    {fetchingDoi ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Auto-Fill from DOI
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Paper Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Dynamic Authors Builder */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-slate-300">Authors *</label>
                  <div className="flex items-center gap-2">
                    {labPeople.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            addLabMemberAsAuthor(e.target.value);
                            e.target.value = '';
                          }
                        }}
                        className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs text-slate-300"
                      >
                        <option value="">+ Quick-add Lab Member</option>
                        {labPeople.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          authors: [...prev.authors, { name: '', isLabMember: false }],
                        }))
                      }
                      className="text-xs text-sky-400 hover:underline cursor-pointer"
                    >
                      + Add Author
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {form.authors.map((author, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        placeholder="Author full name"
                        value={author.name}
                        onChange={(e) => updateAuthor(idx, { name: e.target.value })}
                        className="flex-1 rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => updateAuthor(idx, { isLabMember: !author.isLabMember })}
                        className={`px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                          author.isLabMember
                            ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                            : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                        title="Highlight as lab member"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Lab Member
                      </button>
                      {form.authors.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              authors: prev.authors.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Journal / Venue *
                  </label>
                  <input
                    required
                    value={form.journal}
                    onChange={(e) => setForm({ ...form, journal: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    {PUBLICATION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Year *</label>
                  <input
                    type="number"
                    required
                    min="1900"
                    max="2100"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Volume</label>
                  <input
                    value={form.volume}
                    onChange={(e) => setForm({ ...form, volume: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Issue</label>
                  <input
                    value={form.issue}
                    onChange={(e) => setForm({ ...form, issue: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Pages</label>
                  <input
                    value={form.pages}
                    placeholder="12-24"
                    onChange={(e) => setForm({ ...form, pages: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Citations</label>
                  <input
                    type="number"
                    min="0"
                    value={form.citationCount}
                    onChange={(e) => setForm({ ...form, citationCount: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <MediaUploadField
                label="PDF Link / Upload"
                value={form.pdfUrl}
                onChange={(url) => setForm({ ...form, pdfUrl: url })}
                folder="publications/pdfs"
                accept="application/pdf"
                isPdf
                placeholder="https://arxiv.org/pdf/..."
              />

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Code Repository URL</label>
                <input
                  value={form.codeUrl}
                  onChange={(e) => setForm({ ...form, codeUrl: e.target.value })}
                  placeholder="https://github.com/..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <MediaUploadField
                label="Featured Paper Figure (Optional)"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
                folder="publications/figures"
              />

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Plain-Language Summary (Lay Summary)
                </label>
                <textarea
                  rows={2}
                  value={form.laySummary}
                  onChange={(e) => setForm({ ...form, laySummary: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Abstract</label>
                <textarea
                  rows={4}
                  value={form.abstract}
                  onChange={(e) => setForm({ ...form, abstract: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <TagInput
                label="Keywords"
                values={form.keywords}
                onChange={(keywords) => setForm({ ...form, keywords })}
                placeholder="e.g. Deep Learning, CRISPR..."
              />

              <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isHighlighted)}
                  onChange={(e) => setForm({ ...form, isHighlighted: e.target.checked })}
                  className="w-4 h-4 rounded accent-sky-500"
                />
                Feature this publication on the Homepage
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
                  {editingId ? 'Save Changes' : 'Add Publication'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Publication"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminPublications;
