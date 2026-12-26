import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { peopleApi } from '../../services/api';
import './PersonDetail.css';

const PersonDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchPersonDetails() {
      try {
        setLoading(true);
        setError(null);
        const data = await peopleApi.get(id, controller.signal);
        setPerson(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Person not found');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchPersonDetails();
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading person details...</p>
        </div>
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="page-content">
        <div className="error-container">
          <h2>Person Not Found</h2>
          <p>{error || 'The requested person could not be found.'}</p>
          <button type="button" onClick={() => navigate('/people')} className="back-button">
            Back to People
          </button>
        </div>
      </div>
    );
  }

  const socialEntries = [
    ['Google Scholar', person.socialLinks?.googleScholar],
    ['ORCID', person.socialLinks?.orcid],
    ['GitHub', person.socialLinks?.github],
    ['LinkedIn', person.socialLinks?.linkedin],
    ['Website', person.socialLinks?.website],
  ].filter(([, url]) => Boolean(url));

  return (
    <div className="page-content">
      <div className="person-detail">
        <button type="button" onClick={() => navigate('/people')} className="back-button">
          ← Back to People
        </button>

        <div className="person-detail-content">
          <div className="person-detail-header">
            <div className="person-detail-image">
              <img
                src={person.image || '/default-avatar.svg'}
                alt={person.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/default-avatar.svg';
                }}
              />
            </div>

            <div className="person-detail-info">
              <h1 className="person-detail-name">{person.name}</h1>
              <p className="person-detail-position">
                {person.position}
                {person.department ? ` · ${person.department}` : ''}
              </p>

              <div className="person-contact-info">
                {person.email && (
                  <div className="contact-detail">
                    <span className="contact-icon">✉️</span>
                    <a href={`mailto:${person.email}`} className="contact-link">
                      {person.email}
                    </a>
                  </div>
                )}

                {person.phone && (
                  <div className="contact-detail">
                    <span className="contact-icon">📞</span>
                    <span className="contact-text">{person.phone}</span>
                  </div>
                )}

                {person.office && (
                  <div className="contact-detail">
                    <span className="contact-icon">🏢</span>
                    <span className="contact-text">{person.office}</span>
                  </div>
                )}
              </div>

              {socialEntries.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {socialEntries.map(([label, url]) => (
                    <a
                      key={label}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-medium hover:bg-sky-500/25 transition"
                    >
                      {label} ↗
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="person-detail-body">
            {person.bio && (
              <div className="detail-section">
                <h2>About</h2>
                <p className="person-bio">{person.bio}</p>
              </div>
            )}

            {person.education && (
              <div className="detail-section">
                <h2>Education</h2>
                <p className="person-education">{person.education}</p>
              </div>
            )}

            {person.expertise && person.expertise.length > 0 && (
              <div className="detail-section">
                <h2>Areas of Expertise</h2>
                <div className="expertise-list">
                  {person.expertise.map((skill, index) => (
                    <span key={index} className="expertise-tag-large">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {person.joinDate && (
              <div className="detail-section">
                <h2>Laboratory Affiliation</h2>
                <p className="join-date">
                  Joined in{' '}
                  {new Date(person.joinDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                  })}
                  {person.status === 'alumni' ? ' (Alumni)' : ''}
                </p>
              </div>
            )}

            {person.publications && person.publications.length > 0 && (
              <div className="detail-section">
                <h2>Selected Publications</h2>
                <div className="publications-list">
                  {person.publications.slice(0, 5).map((pub, index) => (
                    <div key={index} className="publication-item">
                      <h4>{pub.title}</h4>
                      <p>
                        {pub.journal} {pub.year ? `(${pub.year})` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {person.awards && person.awards.length > 0 && (
              <div className="detail-section">
                <h2>Awards & Recognition</h2>
                <div className="awards-list">
                  {person.awards.map((award, index) => (
                    <div key={index} className="award-item">
                      <span className="award-title">{award.title}</span>
                      {award.year && <span className="award-year">({award.year})</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonDetail;
