import React, { useState, useEffect, useMemo } from 'react';
import PeopleCard from '../../components/PeopleCard/PeopleCard';
import LoadingScreen from '../../components/LoadingScreen';
import { peopleApi } from '../../services/api';
import './People.css';

const People = () => {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  const fetchPeople = async (signal) => {
    try {
      setLoading(true);
      setError(null);
      const data = await peopleApi.list({}, signal);
      setPeople(data || []);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to fetch people data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchPeople(controller.signal);
    return () => controller.abort();
  }, []);

  const hasAlumni = useMemo(() => people.some((p) => p.status === 'alumni'), [people]);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people.filter((person) => {
      const personStatus = person.status || 'active';
      if (statusFilter !== 'all' && personStatus !== statusFilter) return false;
      if (q) {
        const haystack = [
          person.name,
          person.position,
          person.department,
          ...(person.expertise || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [people, search, statusFilter]);

  if (loading) {
    return (
      <LoadingScreen
        message="Loading Our Amazing Team"
        subMessage="Preparing to introduce you to the brilliant minds driving innovation in our laboratory..."
      />
    );
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="error-container">
          <h2>Oops! Something went wrong</h2>
          <p>{error}</p>
          <button onClick={() => fetchPeople()} className="retry-button">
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

  return (
    <div className="page-content">
      <div className="people-header">
        <h1>Our Team</h1>
        <p className="people-subtitle">
          Meet the brilliant minds driving innovation in our laboratory
        </p>
      </div>

      {people.length > 0 && (
        <div className="max-w-3xl mx-auto mb-8 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-center px-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members by name, role, or expertise..."
            aria-label="Search team members"
            className="flex-1 rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
          />
          {hasAlumni && (
            <div className="inline-flex rounded-xl bg-white/5 border border-white/15 p-1 self-center">
              {[
                ['active', 'Current'],
                ['alumni', 'Alumni'],
                ['all', 'All'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    statusFilter === value
                      ? 'bg-sky-500/25 text-sky-300 border border-sky-400/40'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {filteredPeople.length === 0 ? (
        <div className="empty-state">
          <h3>No team members found</h3>
          <p>
            {people.length === 0
              ? 'Check back soon as we add our team members!'
              : 'No members match your current search or filter.'}
          </p>
        </div>
      ) : (
        <div className="people-grid">
          {filteredPeople.map((person) => (
            <PeopleCard key={person._id} person={person} />
          ))}
        </div>
      )}
    </div>
  );
};

export default People;
