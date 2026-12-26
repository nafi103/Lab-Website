import mongoose from 'mongoose';

const newsSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    excerpt: {
      type: String,
      required: false,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Research',
        'Publication',
        'Event',
        'Award',
        'Conference',
        'Collaboration',
        'General',
      ],
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    publishDate: {
      type: Date,
      default: Date.now,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published',
    },
    readTime: {
      type: Number,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

newsSchema.index({ status: 1, featured: -1, publishDate: -1 });
newsSchema.index({ category: 1 });

const News = mongoose.models.News || mongoose.model('News', newsSchema);

export default News;
