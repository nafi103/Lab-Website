import React from 'react';
import { useNavigate } from 'react-router-dom';
import './NewsCard.css';

// Safely extract plain text without executing inline HTML event handlers
function getPlainTextExcerpt(htmlContent = '', maxLength = 150) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(String(htmlContent), 'text/html');
    const plainText = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    return plainText.length > maxLength
      ? `${plainText.substring(0, maxLength)}...`
      : plainText;
  } catch {
    const fallback = String(htmlContent).replace(/<[^>]*>/g, ' ').trim();
    return fallback.length > maxLength ? `${fallback.substring(0, maxLength)}...` : fallback;
  }
}

const NewsCard = ({ news }) => {
  const navigate = useNavigate();

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const handleClick = () => {
    navigate(`/news/${news._id}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      className="news-card"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
    >
      {news.image && (
        <div className="news-card-image">
          <img
            src={news.image}
            alt={news.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/default-news.svg';
            }}
          />
          {news.featured && <div className="featured-badge">Featured</div>}
        </div>
      )}

      <div className="news-card-content">
        <div className="news-card-main">
          <div className="news-card-header">
            <span className="news-category">{news.category}</span>
            <span className="news-date">{formatDate(news.publishDate)}</span>
          </div>

          <h3 className="news-title">{news.title}</h3>

          <p className="news-excerpt">
            {news.excerpt || getPlainTextExcerpt(news.content)}
          </p>
        </div>

        <div className="news-card-bottom">
          <div className="news-card-footer">
            <div className="news-author">By {news.author}</div>
            {news.readTime && (
              <div className="news-read-time">{news.readTime} min read</div>
            )}
          </div>

          {news.tags && news.tags.length > 0 && (
            <div className="news-tags">
              {news.tags.slice(0, 3).map((tag, index) => (
                <span key={index} className="news-tag">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsCard;
