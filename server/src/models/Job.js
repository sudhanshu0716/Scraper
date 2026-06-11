import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      default: 'Remote',
    },
    salary: {
      type: String,
      default: 'Not Disclosed',
    },
    description: {
      type: String,
      required: true,
    },
    requirements: {
      type: String, // Stringified list or raw text for match analysis
      default: '',
    },
    applyLink: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      required: true, // e.g. 'Internshala', 'Remotive', 'LinkedIn'
    },
    logo: {
      type: String,
      default: '', // Store corporate logo URL or base64 placeholder
    },
    postedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

const Job = mongoose.model('Job', jobSchema);
export default Job;
