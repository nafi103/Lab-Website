import mongoose from 'mongoose';

export const DEFAULT_SITE_SETTINGS = {
  key: 'main',
  labName: 'Research Lab',
  tagline: 'Advancing Scientific Discovery Through Innovation and Collaboration',
  logoUrl: '',
  banner: {
    title: 'Advancing Scientific Discovery',
    subtitle: 'Pioneering research and innovation at the forefront of modern science',
  },
  about: {
    heroTitle: 'About Our Research Lab',
    heroSubtitle: 'Advancing Scientific Discovery Through Innovation and Collaboration',
    heroImage: '/lab-image.png',
    mission: [
      'Our research laboratory is dedicated to pushing the boundaries of scientific knowledge through cutting-edge research, innovative methodologies, and collaborative partnerships. We strive to address real-world challenges while fostering the next generation of scientific leaders.',
      'We believe in the power of interdisciplinary research to solve complex problems and create meaningful impact in our communities and beyond.',
    ],
    researchAreas: [
      {
        title: 'Computational Biology',
        description: 'Leveraging computational methods to understand biological systems and processes.',
      },
      {
        title: 'Data Science & Machine Learning',
        description: 'Developing advanced algorithms and models for complex data analysis and prediction.',
      },
      {
        title: 'Biomedical Engineering',
        description: 'Creating innovative solutions at the intersection of engineering and medicine.',
      },
      {
        title: 'Systems Biology',
        description: 'Understanding biological systems through integrative approaches and modeling.',
      },
      {
        title: 'Quantum Computing',
        description: 'Exploring quantum algorithms and their applications in scientific computing and optimization.',
      },
      {
        title: 'Synthetic Biology',
        description: 'Engineering biological systems to design and construct new biological parts and devices.',
      },
    ],
    facilities: [
      'Our state-of-the-art laboratory facilities are equipped with modern instrumentation and computational resources to support a wide range of research activities. We maintain high-performance computing clusters, advanced microscopy equipment, and specialized software tools for data analysis and modeling.',
      'The lab provides a collaborative environment where researchers from different disciplines can work together on innovative projects. Our open-space design encourages interaction and knowledge sharing among team members.',
    ],
    collaborations: [
      'We actively collaborate with leading research institutions, industry partners, and international organizations to expand the scope and impact of our research. These partnerships enable us to tackle complex challenges that require diverse expertise and resources.',
      'Our collaborative network includes universities, research centers, biotechnology companies, and government agencies, creating opportunities for knowledge exchange and technology transfer.',
    ],
    contactNote:
      'We welcome researchers, students, and professionals to join our academic community and contribute to advancing scientific knowledge through innovative research.',
  },
  contact: {
    addressLines: ['Research Building, Room 301', 'University Campus', 'City, State 12345'],
    email: 'lab@university.edu',
    phone: '(555) 123-4567',
    officeHours: ['Mon - Fri: 9:00 AM - 5:00 PM', 'Lab Access: 24/7 for students'],
    inquiries: [
      {
        title: 'Research Collaborations',
        details: ['For partnership opportunities and collaborative research projects'],
      },
      {
        title: 'Student Opportunities',
        details: ['Information about internships, graduate positions, and research opportunities'],
      },
      {
        title: 'Media & Press',
        details: ['Email: press@university.edu', 'For media inquiries and interviews'],
      },
      {
        title: 'Technology Transfer',
        details: ['Email: transfer@university.edu', 'For licensing and commercialization'],
      },
    ],
  },
  socialLinks: {
    twitter: 'https://twitter.com/researchlab',
    linkedin: 'https://linkedin.com/company/researchlab',
    github: 'https://github.com/researchlab',
    googleScholar: '',
    email: 'contact@researchlab.edu',
  },
  footer: {
    description:
      'Advancing scientific discovery through innovation and collaboration. Our research spans multiple disciplines including machine learning, quantum computing, and computational biology.',
  },
};

const researchAreaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const inquirySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    details: [{ type: String, trim: true }],
  },
  { _id: false }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'main',
    },
    labName: { type: String, default: DEFAULT_SITE_SETTINGS.labName, trim: true },
    tagline: { type: String, default: DEFAULT_SITE_SETTINGS.tagline, trim: true },
    logoUrl: { type: String, default: '', trim: true },
    banner: {
      title: { type: String, default: DEFAULT_SITE_SETTINGS.banner.title },
      subtitle: { type: String, default: DEFAULT_SITE_SETTINGS.banner.subtitle },
    },
    about: {
      heroTitle: { type: String, default: DEFAULT_SITE_SETTINGS.about.heroTitle },
      heroSubtitle: { type: String, default: DEFAULT_SITE_SETTINGS.about.heroSubtitle },
      heroImage: { type: String, default: DEFAULT_SITE_SETTINGS.about.heroImage },
      mission: { type: [String], default: DEFAULT_SITE_SETTINGS.about.mission },
      researchAreas: {
        type: [researchAreaSchema],
        default: DEFAULT_SITE_SETTINGS.about.researchAreas,
      },
      facilities: { type: [String], default: DEFAULT_SITE_SETTINGS.about.facilities },
      collaborations: { type: [String], default: DEFAULT_SITE_SETTINGS.about.collaborations },
      contactNote: { type: String, default: DEFAULT_SITE_SETTINGS.about.contactNote },
    },
    contact: {
      addressLines: { type: [String], default: DEFAULT_SITE_SETTINGS.contact.addressLines },
      email: { type: String, default: DEFAULT_SITE_SETTINGS.contact.email },
      phone: { type: String, default: DEFAULT_SITE_SETTINGS.contact.phone },
      officeHours: { type: [String], default: DEFAULT_SITE_SETTINGS.contact.officeHours },
      inquiries: { type: [inquirySchema], default: DEFAULT_SITE_SETTINGS.contact.inquiries },
    },
    socialLinks: {
      twitter: { type: String, default: DEFAULT_SITE_SETTINGS.socialLinks.twitter },
      linkedin: { type: String, default: DEFAULT_SITE_SETTINGS.socialLinks.linkedin },
      github: { type: String, default: DEFAULT_SITE_SETTINGS.socialLinks.github },
      googleScholar: { type: String, default: '' },
      email: { type: String, default: DEFAULT_SITE_SETTINGS.socialLinks.email },
    },
    footer: {
      description: { type: String, default: DEFAULT_SITE_SETTINGS.footer.description },
    },
  },
  {
    timestamps: true,
  }
);

const SiteSettings =
  mongoose.models.SiteSettings || mongoose.model('SiteSettings', siteSettingsSchema);

export default SiteSettings;
