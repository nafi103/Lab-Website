import mongoose from 'mongoose';

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    isLabMember: {
      type: Boolean,
      required: true,
      default: false,
    },
    personId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      required: false,
    },
  },
  { _id: false }
);

const publicationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    authors: [authorSchema],
    journal: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: Number,
      required: true,
    },
    volume: {
      type: String,
      required: false,
      trim: true,
    },
    issue: {
      type: String,
      required: false,
      trim: true,
    },
    pages: {
      type: String,
      required: false,
      trim: true,
    },
    doi: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      trim: true,
    },
    pdfUrl: {
      type: String,
      required: false,
      trim: true,
    },
    codeUrl: {
      type: String,
      required: false,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'Journal Article',
        'Conference Paper',
        'Research Article',
        'Review Article',
        'Book Chapter',
        'Preprint',
      ],
    },
    abstract: {
      type: String,
      required: false,
    },
    laySummary: {
      type: String,
      required: false,
    },
    keywords: [
      {
        type: String,
        trim: true,
      },
    ],
    imageUrl: {
      type: String,
      required: false,
      trim: true,
    },
    isHighlighted: {
      type: Boolean,
      default: false,
    },
    citationCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

publicationSchema.index({ year: -1, createdAt: -1 });
publicationSchema.index({ type: 1 });

const Publication =
  mongoose.models.Publication || mongoose.model('Publication', publicationSchema);

export default Publication;
