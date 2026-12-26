import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="page-content">
      <div className="max-w-lg mx-auto text-center py-20 px-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
        <div className="text-6xl font-extrabold text-sky-400 mb-3">404</div>
        <h1 className="!text-3xl !mb-3">Page Not Found</h1>
        <p className="text-slate-300 mb-8">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition"
          >
            Back to Home
          </Link>
          <Link
            to="/publications"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-sm font-semibold transition"
          >
            Browse Publications
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
