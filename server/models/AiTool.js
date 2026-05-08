const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: { type: String, required: true },
  pricePerSeat: { type: Number, required: true },
  billing: { type: String, default: 'monthly' },
  features: [String],
  maxTeamSize: { type: Number, default: null },
  bestFor: [String]
});

const aiToolSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  vendor: { type: String, required: true },
  category: {
    type: String,
    required: true,
    enum: ['LLM Chat', 'Code Assistant', 'Image Generation', 'Video Generation',
           'Content Writing', 'Writing Assistant', 'Productivity', 'Meeting Assistant',
           'Research', 'Design']
  },
  icon: { type: String, default: '' },
  plans: [planSchema],
  alternatives: [String]
}, { timestamps: true });

module.exports = mongoose.model('AiTool', aiToolSchema);
