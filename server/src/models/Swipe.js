import mongoose from 'mongoose';

const swipeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    action: {
      type: String,
      enum: ['interested', 'discarded'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate swipes by the same user for the same job
swipeSchema.index({ user: 1, job: 1 }, { unique: true });

const Swipe = mongoose.model('Swipe', swipeSchema);
export default Swipe;
