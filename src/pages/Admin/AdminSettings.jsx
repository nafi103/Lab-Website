import React, { useEffect, useState } from 'react';
import { Save, Loader2, Plus, Trash2, Globe, Sparkles, Info, Phone } from 'lucide-react';
import { settingsApi } from '../../services/api';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { useToast } from '../../components/Admin/ui/ToastProvider';
import MediaUploadField from '../../components/Admin/ui/MediaUploadField';

const TABS = [
  { id: 'general', label: 'General & Banner', icon: Sparkles },
  { id: 'about', label: 'About & Research Areas', icon: Info },
  { id: 'contact', label: 'Contact & Inquiries', icon: Phone },
  { id: 'social', label: 'Social & Footer', icon: Globe },
];

const AdminSettings = () => {
  const { settings, setSettings } = useSiteSettings();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('general');
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned = {
        ...form,
        about: {
          ...form.about,
          mission: (form.about?.mission || []).map((s) => s.trim()).filter(Boolean),
          facilities: (form.about?.facilities || []).map((s) => s.trim()).filter(Boolean),
          collaborations: (form.about?.collaborations || []).map((s) => s.trim()).filter(Boolean),
          researchAreas: (form.about?.researchAreas || []).filter(
            (a) => a.title?.trim() && a.description?.trim()
          ),
        },
        contact: {
          ...form.contact,
          addressLines: (form.contact?.addressLines || []).map((s) => s.trim()).filter(Boolean),
          officeHours: (form.contact?.officeHours || []).map((s) => s.trim()).filter(Boolean),
          inquiries: (form.contact?.inquiries || [])
            .filter((inq) => inq.title?.trim())
            .map((inq) => ({
              title: inq.title.trim(),
              details: (inq.details || []).map((d) => d.trim()).filter(Boolean),
            })),
        },
      };

      const updated = await settingsApi.update(cleaned);
      setSettings(updated);
      toast.success('Site settings saved and published!');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const linesToText = (arr) => (arr || []).join('\n');
  const textToLines = (str) => str.split('\n');

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Site Settings & Content</h1>
          <p className="text-sm text-slate-400 mt-1">
            Dynamically customize your lab branding, homepage banner, About page, and Footer.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save All Changes
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
              activeTab === tab.id
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
            }`}
          >
            <Icon className="w-4 h-4" />
            {tab.label}
          </button>
          );
        })}
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6">
        {activeTab === 'general' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Lab Name *</label>
                <input
                  required
                  value={form.labName || ''}
                  onChange={(e) => setForm({ ...form, labName: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Tagline</label>
                <input
                  value={form.tagline || ''}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <MediaUploadField
              label="Lab Logo (Navbar)"
              value={form.logoUrl || ''}
              onChange={(url) => setForm({ ...form, logoUrl: url })}
              folder="branding"
              helperText="Leave blank to use the default animated lab mark."
            />

            <div className="pt-4 border-t border-slate-800 space-y-4">
              <h2 className="text-sm font-semibold text-white">Homepage Hero Banner</h2>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Banner Headline *</label>
                <input
                  required
                  value={form.banner?.title || ''}
                  onChange={(e) =>
                    setForm({ ...form, banner: { ...form.banner, title: e.target.value } })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Banner Subtitle</label>
                <textarea
                  rows={2}
                  value={form.banner?.subtitle || ''}
                  onChange={(e) =>
                    setForm({ ...form, banner: { ...form.banner, subtitle: e.target.value } })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'about' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">About Hero Title</label>
                <input
                  value={form.about?.heroTitle || ''}
                  onChange={(e) =>
                    setForm({ ...form, about: { ...form.about, heroTitle: e.target.value } })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">About Hero Subtitle</label>
                <input
                  value={form.about?.heroSubtitle || ''}
                  onChange={(e) =>
                    setForm({ ...form, about: { ...form.about, heroSubtitle: e.target.value } })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <MediaUploadField
              label="Lab Hero Photo"
              value={form.about?.heroImage || ''}
              onChange={(url) =>
                setForm({ ...form, about: { ...form.about, heroImage: url } })
              }
              folder="about"
            />

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Our Mission (one paragraph per line)
              </label>
              <textarea
                rows={4}
                value={linesToText(form.about?.mission)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    about: { ...form.about, mission: textToLines(e.target.value) },
                  })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
              />
            </div>

            {/* Dynamic Research Areas */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Research Areas</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      about: {
                        ...form.about,
                        researchAreas: [
                          ...(form.about?.researchAreas || []),
                          { title: '', description: '' },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Area
                </button>
              </div>
              <div className="space-y-3">
                {(form.about?.researchAreas || []).map((area, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800"
                  >
                    <input
                      placeholder="Area Title"
                      value={area.title}
                      onChange={(e) => {
                        const updated = form.about.researchAreas.map((a, i) =>
                          i === idx ? { ...a, title: e.target.value } : a
                        );
                        setForm({ ...form, about: { ...form.about, researchAreas: updated } });
                      }}
                      className="sm:col-span-4 rounded-lg bg-slate-900 border border-slate-700/80 px-3 py-1.5 text-sm text-white"
                    />
                    <input
                      placeholder="Short description..."
                      value={area.description}
                      onChange={(e) => {
                        const updated = form.about.researchAreas.map((a, i) =>
                          i === idx ? { ...a, description: e.target.value } : a
                        );
                        setForm({ ...form, about: { ...form.about, researchAreas: updated } });
                      }}
                      className="sm:col-span-7 rounded-lg bg-slate-900 border border-slate-700/80 px-3 py-1.5 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = form.about.researchAreas.filter((_, i) => i !== idx);
                        setForm({ ...form, about: { ...form.about, researchAreas: updated } });
                      }}
                      className="sm:col-span-1 flex items-center justify-center text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Lab Facilities (one paragraph per line)
              </label>
              <textarea
                rows={4}
                value={linesToText(form.about?.facilities)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    about: { ...form.about, facilities: textToLines(e.target.value) },
                  })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Collaborations & Partnerships (one paragraph per line)
              </label>
              <textarea
                rows={4}
                value={linesToText(form.about?.collaborations)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    about: { ...form.about, collaborations: textToLines(e.target.value) },
                  })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Contact Note</label>
              <textarea
                rows={2}
                value={form.about?.contactNote || ''}
                onChange={(e) =>
                  setForm({ ...form, about: { ...form.about, contactNote: e.target.value } })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
              />
            </div>
          </>
        )}

        {activeTab === 'contact' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">General Email</label>
                <input
                  value={form.contact?.email || ''}
                  onChange={(e) =>
                    setForm({ ...form, contact: { ...form.contact, email: e.target.value } })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">General Phone</label>
                <input
                  value={form.contact?.phone || ''}
                  onChange={(e) =>
                    setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Lab Address (one line per row)
                </label>
                <textarea
                  rows={3}
                  value={linesToText(form.contact?.addressLines)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contact: { ...form.contact, addressLines: textToLines(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Office Hours (one line per row)
                </label>
                <textarea
                  rows={3}
                  value={linesToText(form.contact?.officeHours)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contact: { ...form.contact, officeHours: textToLines(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            {/* Inquiry Blocks */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">Additional Contact / Inquiry Cards</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      contact: {
                        ...form.contact,
                        inquiries: [
                          ...(form.contact?.inquiries || []),
                          { title: '', details: [''] },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Inquiry Card
                </button>
              </div>
              {(form.contact?.inquiries || []).map((inq, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2"
                >
                  <div className="flex gap-2">
                    <input
                      placeholder="Card Title (e.g. Student Opportunities)"
                      value={inq.title}
                      onChange={(e) => {
                        const updated = form.contact.inquiries.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        );
                        setForm({ ...form, contact: { ...form.contact, inquiries: updated } });
                      }}
                      className="flex-1 rounded-lg bg-slate-900 border border-slate-700/80 px-3 py-1.5 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = form.contact.inquiries.filter((_, i) => i !== idx);
                        setForm({ ...form, contact: { ...form.contact, inquiries: updated } });
                      }}
                      className="text-slate-500 hover:text-rose-400 px-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Details (one per line)..."
                    value={linesToText(inq.details)}
                    onChange={(e) => {
                      const updated = form.contact.inquiries.map((item, i) =>
                        i === idx ? { ...item, details: textToLines(e.target.value) } : item
                      );
                      setForm({ ...form, contact: { ...form.contact, inquiries: updated } });
                    }}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700/80 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'social' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                ['twitter', 'Twitter / X URL'],
                ['linkedin', 'LinkedIn URL'],
                ['github', 'GitHub URL'],
                ['googleScholar', 'Google Scholar URL'],
                ['email', 'Public Contact Email'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-300 mb-1">{label}</label>
                  <input
                    value={form.socialLinks?.[key] || ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        socialLinks: { ...form.socialLinks, [key]: e.target.value },
                      })
                    }
                    className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Footer Description</label>
              <textarea
                rows={3}
                value={form.footer?.description || ''}
                onChange={(e) =>
                  setForm({ ...form, footer: { ...form.footer, description: e.target.value } })
                }
                className="w-full rounded-xl bg-slate-950 border border-slate-700/80 px-3.5 py-2 text-sm text-white"
              />
            </div>
          </>
        )}
      </div>
    </form>
  );
};

export default AdminSettings;
