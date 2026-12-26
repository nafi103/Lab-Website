import mongoose from 'mongoose';

const awardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    year: { type: String, required: false, trim: true },
  },
  { _id: false }
);

const personPublicationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    journal: { type: String, required: false, trim: true },
    year: { type: String, required: false, trim: true },
  },
  { _id: false }
);

const personSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    position: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      required: false,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: false,
      trim: true,
    },
    office: {
      type: String,
      required: false,
      trim: true,
    },
    bio: {
      type: String,
      required: false,
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
    expertise: [
      {
        type: String,
        trim: true,
      },
    ],
    education: {
      type: String,
      required: false,
    },
    joinDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'alumni'],
      default: 'active',
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    socialLinks: {
      googleScholar: { type: String, trim: true },
      github: { type: String, trim: true },
      linkedin: { type: String, trim: true },
      orcid: { type: String, trim: true },
      website: { type: String, trim: true },
    },
    awards: [awardSchema],
    publications: [personPublicationSchema],
  },
  {
    timestamps: true,
  }
);

personSchema.index({ status: 1, displayOrder: 1, createdAt: -1 });

const Person = mongoose.models.Person || mongoose.model('Person', personSchema);

export default Person;
