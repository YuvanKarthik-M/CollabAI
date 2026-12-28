const mongoose = require('mongoose');

const skillEmbeddingSchema = new mongoose.Schema({
  skill: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  embedding: {
    type: [Number],
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('SkillEmbedding', skillEmbeddingSchema);
