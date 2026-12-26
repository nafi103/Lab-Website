import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';
import defaultLogo from '../../assets/react.svg';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { settings } = useSiteSettings();

  const toggleMenu = () => setIsOpen((prev) => !prev);
  const closeMenu = () => setIsOpen(false);

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <nav className="navbar" aria-label="Primary navigation">
      <div className="navbar-container">
        <div className="navbar-logo">
          <Link to="/" onClick={closeMenu} aria-label={`${settings.labName || 'Research Lab'} Home`}>
            <img
              src={settings.logoUrl || defaultLogo}
              alt={`${settings.labName || 'Lab'} Logo`}
              className="logo-image"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = defaultLogo;
              }}
            />
          </Link>
        </div>

        <button
          type="button"
          className="mobile-menu-icon"
          onClick={toggleMenu}
          aria-expanded={isOpen}
          aria-label="Toggle navigation menu"
        >
          <span className={isOpen ? 'bar open' : 'bar'}></span>
          <span className={isOpen ? 'bar open' : 'bar'}></span>
          <span className={isOpen ? 'bar open' : 'bar'}></span>
        </button>

        <ul className={isOpen ? 'nav-menu active' : 'nav-menu'}>
          {[
            { to: '/', label: 'Home' },
            { to: '/publications', label: 'Publications' },
            { to: '/news', label: 'News' },
            { to: '/people', label: 'People' },
            { to: '/about', label: 'About' },
          ].map(({ to, label }) => (
            <li key={to} className="nav-item">
              <Link
                to={to}
                className={`nav-link ${isActive(to) ? 'nav-link-active' : ''}`}
                onClick={closeMenu}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
