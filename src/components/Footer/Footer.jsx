import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { settings } = useSiteSettings();

  const researchAreas = (settings.about?.researchAreas || []).slice(0, 5);
  const addressLines = settings.contact?.addressLines || [];
  const officeHours = settings.contact?.officeHours || [];
  const social = settings.socialLinks || {};

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          {/* Lab Information and Branding */}
          <div className="footer-section">
            <div className="footer-logo">
              <div className="logo-icon">
                <div className="atom">
                  <div className="nucleus"></div>
                  <div className="orbit orbit-1"></div>
                  <div className="orbit orbit-2"></div>
                  <div className="orbit orbit-3"></div>
                </div>
              </div>
              <h3>{settings.labName || 'Research Lab'}</h3>
            </div>
            <p className="footer-description">
              {settings.footer?.description}
            </p>
            <div className="social-links">
              {social.twitter && (
                <a href={social.twitter} target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                  <span className="social-icon">🐦</span>
                </a>
              )}
              {social.linkedin && (
                <a href={social.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <span className="social-icon">💼</span>
                </a>
              )}
              {social.github && (
                <a href={social.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                  <span className="social-icon">💻</span>
                </a>
              )}
              {social.googleScholar && (
                <a href={social.googleScholar} target="_blank" rel="noopener noreferrer" aria-label="Google Scholar">
                  <span className="social-icon">🎓</span>
                </a>
              )}
              {social.email && (
                <a href={`mailto:${social.email}`} aria-label="Email">
                  <span className="social-icon">✉️</span>
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/people">Our Team</Link></li>
              <li><Link to="/publications">Publications</Link></li>
              <li><Link to="/news">News & Updates</Link></li>
            </ul>
          </div>

          {/* Research Areas */}
          <div className="footer-section">
            <h4>Research Areas</h4>
            <div className="footer-research-area">
              {researchAreas.map((area, idx) => (
                <p key={idx}>{area.title}</p>
              ))}
            </div>
          </div>

          {/* Contact Info */}
          <div className="footer-section">
            <h4>Contact Information</h4>
            <div className="contact-info">
              {addressLines.length > 0 && (
                <div className="footer-contact-item">
                  <span className="contact-icon">📍</span>
                  <div>
                    {addressLines.map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                </div>
              )}
              {officeHours.length > 0 && (
                <div className="footer-contact-item">
                  <span className="contact-icon">🕒</span>
                  <div>
                    <p><strong>Office Hours:</strong></p>
                    {officeHours.map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <div className="copyright">
              <p>&copy; {currentYear} {settings.labName || 'Research Lab'}. All rights reserved.</p>
            </div>
            <div className="footer-bottom-links">
              <Link to="/about">Contact</Link>
              <Link to="/admin">Admin Portal</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
