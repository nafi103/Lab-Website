import React, { useState, useEffect, useMemo } from 'react';
import NewsCard from '../../components/NewsCard';
import LoadingScreen from '../../components/LoadingScreen';
import { newsApi } from '../../services/api';
import './News.css';

const News = () => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [categories, setCategories] = useState(['all']);
  const [search, setSearch] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    newsApi
      .categories(controller.signal)
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(['all', ...data]);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isFirst = loading;

    async function loadNews() {
      try {
        if (!isFirst) setIsUpdating(true);
        setError(null);
        const data = await newsApi.list(
          { category: selectedCategory },
          controller.signal
        );
        const sortedNews = [...(data || [])].sort((a, b) => {
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          return new Date(b.publishDate) - new Date(a.publishDate);
        });
        setNews(sortedNews);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to fetch news');
        }
      } finally {
        setLoading(false);
        setIsUpdating(false);
      }
    }

    loadNews();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  const filteredNews = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return news;
    return news.filter((item) => {
      const haystack = [item.title, item.excerpt, item.author, ...(item.tags || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [news, search]);

  if (loading) {
    return (
      <LoadingScreen
        message="Loading Latest News"
        subMessage="Fetching the most recent updates and developments from our laboratory..."
      />
    );
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="news-page">
          <div className="news-header">
            <h1>Latest News</h1>
            <p>Stay updated with the latest developments and achievements from our research laboratory.</p>
          </div>
          <div className="error-message">
            Error loading news: {error}
            <br />
            <span className="error-hint">Please check your internet connection or try again later.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="news-page">
        <div className="news-header">
          <h1>Latest News</h1>
          <p>Stay updated with the latest developments and achievements from our research laboratory.</p>
        </div>

        <div className="news-filters">
          <div className="max-w-md mx-auto mb-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles by title, author, or tag..."
              aria-label="Search news articles"
              className="w-full rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="category-filters">
            <span className="filter-label">Filter by category:</span>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`category-filter ${selectedCategory === category ? 'active' : ''}`}
                onClick={() => setSelectedCategory(category)}
              >
                {category === 'all' ? 'All News' : category}
              </button>
            ))}
          </div>
        </div>

        <div className={`news-content ${isUpdating ? 'updating' : 'updated'}`}>
          {filteredNews.length === 0 ? (
            <div className="no-news">
              <h3>No news articles found</h3>
              <p>
                {search
                  ? `No articles matched "${search}".`
                  : selectedCategory === 'all'
                    ? 'No news articles have been published yet. Check back soon!'
                    : `No news articles found in the "${selectedCategory}" category.`}
              </p>
            </div>
          ) : (
            <div className="news-grid">
              {filteredNews.map((newsItem) => (
                <NewsCard key={newsItem._id} news={newsItem} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default News;
