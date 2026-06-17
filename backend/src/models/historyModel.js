import mongoose from "mongoose";

const historySchema = new mongoose.Schema({
  userId: {
    type: String,
    ref: "User",
    required: true,
  },
  trackId: {
    type: String,
    required: true,
  },
  trackName: {
    type: String,
    required: true,
  },
  artistName: {
    type: String,
    default: "Unknown Artist",
  },
  genre: {
    type: String,
    default: "Bollywood",
  },
  mood: {
    type: String,
    default: "relax",
  },
  durationMs: {
    type: Number,
    default: 180000, // 3 mins default
  },
  listenedAt: {
    type: Date,
    default: Date.now,
  },
});

const History = mongoose.model("History", historySchema);
export default History;
