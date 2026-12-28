const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['student', 'admin', 'organisation'], 
    default: 'student' 
  },
  skills: [String],
  interests: [String],
  embedding: { type: [Number], default: [], select: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);