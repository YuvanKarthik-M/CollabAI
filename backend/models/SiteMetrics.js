const mongoose = require('mongoose');

const siteMetricsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, default: 'global' },
  totalRequests: { type: Number, default: 0 },
  totalViews: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('SiteMetrics', siteMetricsSchema);
