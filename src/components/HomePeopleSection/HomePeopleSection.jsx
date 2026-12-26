import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { peopleApi } from '../../services/api';
import './HomePeopleSection.css';

const HomePeopleSection = () => {
  const [people, setPeople] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stepPx, setStepPx] = useState(344);
  const [maxIndex, setMaxIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    async function fetchPeople() {
      try {
        setLoading(true);
        const data = await peopleApi.list({ status: 'active', limit: 12 }, controller.signal);
        setPeople(data || []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to fetch people');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchPeople();
    return () => controller.abort();
  }, []);

  // Dynamically compute card step width & max scroll index for any viewport size
  const measureCarousel = useCallback(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track || people.length === 0) return;

    const firstCard = track.querySelector('.home-people-card');
    if (!firstCard) return;

    const trackStyle = window.getComputedStyle(track);
    const gap = parseFloat(trackStyle.gap || '24') || 24;
    const cardWidth = firstCard.getBoundingClientRect().width;
    const step = cardWidth + gap;
    const visibleCards = Math.max(1, Math.floor((container.clientWidth + gap) / step));
    const computedMax = Math.max(0, people.length - visibleCards);

    setStepPx(step);
    setMaxIndex(computedMax);
    setCurrentIndex((prev) => Math.min(prev, computedMax));
  }, [people.length]);

  useEffect(() => {
    measureCarousel();
    window.addEventListener('resize', measureCarousel);
    return () => window.removeEventListener('resize', measureCarousel);
  }, [measureCarousel]);

  useEffect(() => {
    if (maxIndex <= 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 4500);
    return () => clearInterval(interval);
  }, [maxIndex]);

  const handlePersonClick = (person) => navigate(`/people/${person._id}`);
  const handleNextClick = () => setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  const handlePrevClick = () => setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));

  if (loading) {
    return (
      <section className="home-people-section">
        <div className="home-people-loading">
          <div className="loading-spinner"></div>
          <p>Loading team members...</p>
        </div>
      </section>
    );
  }

  if (error || people.length === 0) {
    return null;
  }

  return (
    <section className="home-people-section">
      <div className="home-people-container">
        <div className="home-people-header">
          <div className="home-people-header-content">
            <h2>Meet Our Team</h2>
            <p>Discover the brilliant minds driving innovation and research in our laboratory</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/people')}
            className="home-people-view-all-btn"
          >
            View All Team Members
          </button>
        </div>

        <div className="home-people-carousel">
          {maxIndex > 0 && (
            <>
              <button
                type="button"
                className="carousel-nav-btn prev-btn"
                onClick={handlePrevClick}
                aria-label="Previous team member"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <button
                type="button"
                className="carousel-nav-btn next-btn"
                onClick={handleNextClick}
                aria-label="Next team member"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          )}

          <div className="home-people-track-container" ref={containerRef}>
            <div
              ref={trackRef}
              className="home-people-track"
              style={{
                transform: `translateX(-${currentIndex * stepPx}px)`,
                transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              {people.map((person) => (
                <div
                  key={person._id}
                  className="home-people-card"
                  onClick={() => handlePersonClick(person)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePersonClick(person);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div className="home-people-card-image">
                    <img
                      src={person.image || '/default-avatar.svg'}
                      alt={person.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/default-avatar.svg';
                      }}
                    />
                  </div>
                  <div className="home-people-card-content">
                    <h3>{person.name}</h3>
                    <p className="home-people-position">{person.position}</p>
                    {person.department && (
                      <p className="home-people-department">{person.department}</p>
                    )}
                    {person.expertise && person.expertise.length > 0 && (
                      <div className="home-people-expertise">
                        <span className="expertise-tag">{person.expertise[0]}</span>
                        {person.expertise.length > 1 && (
                          <span className="expertise-more">+{person.expertise.length - 1}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomePeopleSection;
