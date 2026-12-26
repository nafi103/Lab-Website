import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingScreen from '../LoadingScreen';
import { newsApi } from '../../services/api';
import './HomeNewsSection.css';

const HomeNewsSection = () => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    async function fetchLatestNews() {
      try {
        const data = await newsApi.list({ limit: 4 }, controller.signal);
        const sortedNews = [...(data || [])].sort((a, b) => {
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          return new Date(b.publishDate) - new Date(a.publishDate);
        });
        setNews(sortedNews.slice(0, 4));
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to fetch news');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchLatestNews();
    return () => controller.abort();
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleNewsClick = (newsId) => navigate(`/news/${newsId}`);

  const handleKeyDown = (e, newsId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleNewsClick(newsId);
    }
  };

  return (
    <section className="home-news-section">
      <div className="home-news-container">
        <div className="home-news-header">
          <div className="home-news-header-content">
            <h2>Latest News</h2>
            <p>Stay updated with our latest research developments and achievements</p>
          </div>
          <button
            type="button"
            className="view-all-news-btn"
            onClick={() => navigate('/news')}
          >
            View All News
          </button>
        </div>

        <div className="home-news-content-wrapper">
          {loading ? (
            <div className="home-news-loading">
              <LoadingScreen message="Loading Latest News" />
            </div>
          ) : error ? (
            <div className="home-news-error">
              <p>Unable to load news at the moment</p>
            </div>
          ) : news.length > 0 ? (
            <div className="home-news-content">
              <div className="home-news-grid">
                {/* Main Featured News */}
                <div
                  className="home-news-main"
                  onClick={() => handleNewsClick(news[0]._id)}
                  onKeyDown={(e) => handleKeyDown(e, news[0]._id)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="home-news-main-image">
                    <img
                      src={news[0].image || '/default-news.svg'}
                      alt={news[0].title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/default-news.svg';
                      }}
                    />
                    {news[0].featured && <span className="featured-badge">Featured</span>}
                  </div>
                  <div className="home-news-main-content">
                    <div className="home-news-category">{news[0].category}</div>
                    <h3>{news[0].title}</h3>
                    {news[0].excerpt && <p className="home-news-excerpt">{news[0].excerpt}</p>}
                    <div className="home-news-meta">
                      <span className="home-news-date">{formatDate(news[0].publishDate)}</span>
                      <span className="home-news-author">By {news[0].author}</span>
                    </div>
                  </div>
                </div>

                {/* Secondary News */}
                <div className="home-news-secondary">
                  {news.slice(1, 4).map((newsItem) => (
                    <div
                      key={newsItem._id}
                      className="home-news-item"
                      onClick={() => handleNewsClick(newsItem._id)}
                      onKeyDown={(e) => handleKeyDown(e, newsItem._id)}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="home-news-item-image">
                        <img
                          src={newsItem.image || '/default-news.svg'}
                          alt={newsItem.title}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-news.svg';
                          }}
                        />
                        {newsItem.featured && (
                          <span className="featured-badge-small">Featured</span>
                        )}
                      </div>
                      <div className="home-news-item-content">
                        <div className="home-news-category">{newsItem.category}</div>
                        <h4>{newsItem.title}</h4>
                        <div className="home-news-meta">
                          <span className="home-news-date">
                            {formatDate(newsItem.publishDate)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="home-news-empty">
              <p>No news articles available at the moment</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HomeNewsSection;
