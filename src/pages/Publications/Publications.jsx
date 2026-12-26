import React, { useState, useEffect, useMemo } from 'react';
import LoadingScreen from '../../components/LoadingScreen';
import { publicationsApi } from '../../services/api';
import './Publications.css';

const PUBLICATION_TYPES = [
  'Journal Article',
  'Conference Paper',
  'Research Article',
  'Review Article',
  'Book Chapter',
  'Preprint',
];

const Publications = () => {
  const [publications, setPublications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedAbstracts, setExpandedAbstracts] = useState({});

  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [labMemberOnly, setLabMemberOnly] = useState(false);

  const loadData = async (signal) => {
    try {
      setLoading(true);
      setError(null);
      const [pubs, summary] = await Promise.all([
        publicationsApi.list({}, signal),
        publicationsApi.stats(signal).catch(() => null),
      ]);
      setPublications(pubs || []);
      setStats(summary?.summary || null);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to fetch publications');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, []);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(publications.map((p) => p.year).filter(Boolean)));
    return years.sort((a, b) => b - a);
  }, [publications]);

  const filteredPublications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publications.filter((pub) => {
      if (selectedYear !== 'all' && String(pub.year) !== String(selectedYear)) return false;
      if (selectedType !== 'all' && pub.type !== selectedType) return false;
      if (labMemberOnly && !(pub.authors || []).some((a) => a.isLabMember)) return false;
      if (q) {
        const haystack = [
          pub.title,
          pub.journal,
          pub.doi,
          ...(pub.keywords || []),
          ...(pub.authors || []).map((a) => a.name),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [publications, search, selectedYear, selectedType, labMemberOnly]);

  const publicationsByYear = useMemo(() => {
    return filteredPublications.reduce((acc, pub) => {
      const yr = pub.year || 'Other';
      if (!acc[yr]) acc[yr] = [];
      acc[yr].push(pub);
      return acc;
    }, {});
  }, [filteredPublications]);

  const sortedYears = useMemo(
    () => Object.keys(publicationsByYear).sort((a, b) => Number(b) - Number(a)),
    [publicationsByYear]
  );

  const toggleAbstract = (id) => {
    setExpandedAbstracts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const renderAuthors = (authors = []) => {
    return authors.map((author, index) => (
      <span key={index}>
        {author.isLabMember ? (
          <strong className="lab-member">{author.name}</strong>
        ) : (
          <span>{author.name}</span>
        )}
        {index < authors.length - 1 && ', '}
      </span>
    ));
  };

  const formatCitation = (pub) => {
    const parts = [];
    if (pub.year) parts.push(String(pub.year));
    if (pub.volume) {
      parts.push(`Vol. ${pub.volume}${pub.issue ? `(${pub.issue})` : ''}`);
    } else if (pub.issue) {
      parts.push(`Issue ${pub.issue}`);
    }
    if (pub.pages) parts.push(`pp. ${pub.pages}`);
    return parts.join(', ');
  };

  if (loading) {
    return (
      <LoadingScreen
        message="Loading Publications"
        subMessage="Retrieving our latest research papers and scholarly articles..."
      />
    );
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="error-container">
          <h2>Oops! Something went wrong</h2>
          <p>{error}</p>
          <button onClick={() => loadData()} className="retry-button">
            Try Again
          </button>
          <div className="error-help">
            <p>Unable to connect to the API server.</p>
            <p>Please check your internet connection or try again later.</p>
          </div>
        </div>
      </div>
    );
  }

  const totalPublications = stats?.totalPublications ?? publications.length;
  const totalCitations =
    stats?.totalCitations ??
    publications.reduce((sum, p) => sum + (Number(p.citationCount) || 0), 0);
  const yearsActive = stats?.yearsActive ?? availableYears.length;

  return (
    <div className="page-content">
      <div className="publications-page">
        <div className="publications-header">
          <h1>Publications</h1>
          <p className="publications-subtitle">
            Explore our peer-reviewed research papers, conference proceedings, and preprints
          </p>
          <div className="publications-stats">
            <div className="stat-item">
              <span className="stat-number">{totalPublications}</span>
              <span className="stat-label">Publications</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{totalCitations.toLocaleString()}</span>
              <span className="stat-label">Citations</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{yearsActive}</span>
              <span className="stat-label">Active Years</span>
            </div>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="max-w-[1000px] mx-auto mb-8 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, journal, keyword, or DOI..."
            aria-label="Search publications"
            className="flex-1 rounded-xl bg-slate-950/60 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
          />
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Filter by year"
            className="rounded-xl bg-slate-950/70 border border-white/15 px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
          >
            <option value="all">All Years</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Filter by publication type"
            className="rounded-xl bg-slate-950/70 border border-white/15 px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-sky-400"
          >
            <option value="all">All Types</option>
            {PUBLICATION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs text-slate-200 px-2 whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={labMemberOnly}
              onChange={(e) => setLabMemberOnly(e.target.checked)}
              className="w-4 h-4 accent-sky-500"
            />
            Lab authors only
          </label>
        </div>

        <div className="publications-content">
          {sortedYears.length === 0 ? (
            <div className="text-center py-16 px-4 rounded-2xl bg-white/5 border border-white/10">
              <h3 className="!text-xl !mb-2">No matching publications found</h3>
              <p className="text-slate-400 text-sm">
                Try clearing your search or adjusting the filters above.
              </p>
            </div>
          ) : (
            sortedYears.map((year) => (
              <div key={year} className="year-section">
                <h2 className="year-header">{year}</h2>
                {publicationsByYear[year].map((publication, index) => {
                  const pubId = publication._id || publication.id;
                  const citation = formatCitation(publication);

                  return (
                    <div
                      key={pubId}
                      className="publication-item"
                      style={{ animationDelay: `${0.1 + Math.min(index, 6) * 0.08}s` }}
                    >
                      <div className="publication-header">
                        <div className="publication-type">{publication.type}</div>
                        <div className="publication-links">
                          {publication.doi && (
                            <a
                              href={`https://doi.org/${publication.doi}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-button doi-link"
                            >
                              <span className="link-icon">🔗</span>
                              DOI
                            </a>
                          )}
                          {publication.pdfUrl && (
                            <a
                              href={publication.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-button pdf-link"
                            >
                              <span className="link-icon">📄</span>
                              PDF
                            </a>
                          )}
                          {publication.codeUrl && (
                            <a
                              href={publication.codeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-button code-link"
                            >
                              <span className="link-icon">💻</span>
                              Code
                            </a>
                          )}
                        </div>
                      </div>

                      <h3 className="publication-title">{publication.title}</h3>

                      {publication.authors && publication.authors.length > 0 && (
                        <p className="publication-authors">{renderAuthors(publication.authors)}</p>
                      )}

                      <div className="publication-details">
                        <span className="publication-journal">{publication.journal}</span>
                        {citation && <span className="publication-citation">{citation}</span>}
                      </div>

                      {publication.keywords && publication.keywords.length > 0 && (
                        <div className="publication-keywords">
                          <strong>Keywords:</strong> {publication.keywords.join(', ')}
                        </div>
                      )}

                      {publication.laySummary && (
                        <div className="publication-lay-summary">
                          <strong>Summary:</strong> {publication.laySummary}
                        </div>
                      )}

                      {publication.imageUrl && (
                        <div className="publication-image">
                          <img src={publication.imageUrl} alt={publication.title} />
                        </div>
                      )}

                      {publication.abstract && (
                        <div className="publication-abstract">
                          <button
                            type="button"
                            className="abstract-toggle"
                            onClick={() => toggleAbstract(pubId)}
                          >
                            {expandedAbstracts[pubId] ? 'Hide Abstract' : 'Show Abstract'}
                          </button>
                          {expandedAbstracts[pubId] && (
                            <p className="abstract-text">{publication.abstract}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Publications;
