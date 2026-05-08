const mongoose = require('mongoose');

const toolEntrySchema = new mongoose.Schema({
  toolName: { type: String, required: true },
  plan: { type: String, required: true },
  monthlyCost: { type: Number, required: true },
  seats: { type: Number, default: 1 }
});

const recommendationSchema = new mongoose.Schema({
  toolName: String,
  currentPlan: String,
  currentCost: Number,
  recommendation: {
    type: String,
    enum: ['KEEP', 'DOWNGRADE', 'SWITCH', 'CONSOLIDATE', 'REMOVE']
  },
  suggestedTool: String,
  suggestedPlan: String,
  suggestedCost: Number,
  savings: Number,
  reason: String
});

const auditSchema = new mongoose.Schema({
  shareId: { type: String, required: true, unique: true, index: true },
  companyName: { type: String, default: '' },
  teamSize: { type: Number, required: true },
  primaryUseCase: { type: String, required: true },
  tools: [toolEntrySchema],
  results: {
    totalCurrentSpend: Number,
    totalOptimizedSpend: Number,
    monthlySavings: Number,
    annualSavings: Number,
    savingsPercentage: Number,
    recommendations: [recommendationSchema],
    insights: [String]
  },
  email: { type: String, default: '' },
  consultationBooked: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Audit', auditSchema);
