const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
      unique: true,
    },
    source: {
      type: String,
      maxlength: 200,
    },
    page: {
      type: String,
      maxlength: 200,
    },
    utm: {
      source: { type: String, maxlength: 200 },
      medium: { type: String, maxlength: 200 },
      campaign: { type: String, maxlength: 200 },
      content: { type: String, maxlength: 200 },
      term: { type: String, maxlength: 200 },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'waitlist',
  }
);

module.exports = mongoose.model('Waitlist', waitlistSchema);
