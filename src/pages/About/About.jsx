import React from 'react';
import './About.css';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const About = () => {
  const { settings } = useSiteSettings();
  const about = settings.about || {};
  const contact = settings.contact || {};

  return (
    <div className="page-content">
      <div className="about-hero">
        <div className="hero-content">
          <h1>{about.heroTitle || `About ${settings.labName || 'Our Research Lab'}`}</h1>
          <p className="hero-subtitle">{about.heroSubtitle || settings.tagline}</p>
        </div>
        <div className="hero-image">
          <img
            src={about.heroImage || '/lab-image.png'}
            alt={settings.labName || 'Our Research Laboratory'}
            className="lab-image"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/lab-image.png';
            }}
          />
        </div>
      </div>

      <div className="about-content">
        {about.mission && about.mission.length > 0 && (
          <div className="about-section">
            <h2>Our Mission</h2>
            {about.mission.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        )}

        {about.researchAreas && about.researchAreas.length > 0 && (
          <div className="about-section">
            <h2>Research Areas</h2>
            <div className="research-areas">
              {about.researchAreas.map((area, idx) => (
                <div key={idx} className="research-item">
                  <h3>{area.title}</h3>
                  <p>{area.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {about.facilities && about.facilities.length > 0 && (
          <div className="about-section">
            <h2>Lab Facilities</h2>
            {about.facilities.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        )}

        {about.collaborations && about.collaborations.length > 0 && (
          <div className="about-section">
            <h2>Collaborations & Partnerships</h2>
            {about.collaborations.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        )}

        <div className="contact-section">
          <h2>Contact Information</h2>
          <div className="contact-grid">
            {contact.addressLines && contact.addressLines.length > 0 && (
              <div className="contact-item">
                <h3>Lab Address</h3>
                <p>
                  {contact.addressLines.map((line, idx) => (
                    <React.Fragment key={idx}>
                      {line}
                      {idx < contact.addressLines.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              </div>
            )}

            {(contact.email || contact.phone) && (
              <div className="contact-item">
                <h3>General Inquiries</h3>
                <p>
                  {contact.email && (
                    <>
                      Email: {contact.email}
                      {contact.phone && <br />}
                    </>
                  )}
                  {contact.phone && <>Phone: {contact.phone}</>}
                </p>
              </div>
            )}

            {(contact.inquiries || []).map((inq, idx) => (
              <div key={idx} className="contact-item">
                <h3>{inq.title}</h3>
                <p>
                  {(inq.details || []).map((line, lineIdx) => (
                    <React.Fragment key={lineIdx}>
                      {line}
                      {lineIdx < inq.details.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              </div>
            ))}
          </div>
          {about.contactNote && <p className="contact-note">{about.contactNote}</p>}
        </div>
      </div>
    </div>
  );
};

export default About;
