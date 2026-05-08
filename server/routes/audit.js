const express = require('express');
const router = express.Router();
const AiTool = require('../models/AiTool');
const Audit = require('../models/Audit');
const { runAudit } = require('../engine/auditEngine');

// We need nanoid - using dynamic import for ESM module
let nanoid;
async function getNanoid() {
  if (!nanoid) {
    const mod = await import('nanoid');
    nanoid = mod.nanoid;
  }
  return nanoid;
}

/**
 * GET /api/tools
 * Returns all AI tools and their pricing plans
 */
router.get('/tools', async (req, res) => {
  try {
    const tools = await AiTool.find({}).sort({ category: 1, name: 1 });
    res.json(tools);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tools' });
  }
});

/**
 * POST /api/audit
 * Submit audit data, run the engine, save results, return them
 */
router.post('/audit', async (req, res) => {
  try {
    const { tools, teamSize, primaryUseCase, companyName } = req.body;

    if (!tools || !tools.length || !teamSize || !primaryUseCase) {
      return res.status(400).json({ error: 'Missing required fields: tools, teamSize, primaryUseCase' });
    }

    // Get all tool data from DB for the engine
    const allToolsData = await AiTool.find({}).lean();

    // Run the audit engine
    const results = runAudit({ tools, teamSize, primaryUseCase }, allToolsData);

    // Generate unique share ID
    const generateId = await getNanoid();
    const shareId = generateId(10);

    // Save the audit
    const audit = new Audit({
      shareId,
      companyName: companyName || '',
      teamSize,
      primaryUseCase,
      tools,
      results
    });

    await audit.save();

    res.json({
      shareId,
      results
    });
  } catch (err) {
    console.error('Audit error:', err);
    res.status(500).json({ error: 'Failed to run audit' });
  }
});

/**
 * GET /api/audit/:shareId
 * Get a saved audit by its share ID
 */
router.get('/audit/:shareId', async (req, res) => {
  try {
    const audit = await Audit.findOne({ shareId: req.params.shareId });
    if (!audit) {
      return res.status(404).json({ error: 'Audit not found' });
    }
    res.json(audit);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch audit' });
  }
});

/**
 * PATCH /api/audit/:shareId/email
 * Capture email for an existing audit
 */
router.patch('/audit/:shareId/email', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const audit = await Audit.findOneAndUpdate(
      { shareId: req.params.shareId },
      { email },
      { new: true }
    );

    if (!audit) {
      return res.status(404).json({ error: 'Audit not found' });
    }

    // In production, you'd send the report email here
    console.log(`📧 Email captured for audit ${req.params.shareId}: ${email}`);

    res.json({ success: true, message: 'Email captured successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to capture email' });
  }
});

/**
 * PATCH /api/audit/:shareId/consultation
 * Mark consultation as booked
 */
router.patch('/audit/:shareId/consultation', async (req, res) => {
  try {
    const audit = await Audit.findOneAndUpdate(
      { shareId: req.params.shareId },
      { consultationBooked: true },
      { new: true }
    );

    if (!audit) {
      return res.status(404).json({ error: 'Audit not found' });
    }

    console.log(`📅 Consultation booked for audit ${req.params.shareId}`);

    res.json({ success: true, message: 'Consultation booked' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to book consultation' });
  }
});

/**
 * GET /api/og/:shareId
 * Returns OG-ready HTML for social media crawlers
 */
router.get('/og/:shareId', async (req, res) => {
  try {
    const audit = await Audit.findOne({ shareId: req.params.shareId });
    if (!audit) {
      return res.status(404).send('Not found');
    }

    const title = `StackAudit: $${audit.results.monthlySavings}/mo in AI savings found!`;
    const description = `This team spends $${audit.results.totalCurrentSpend}/mo on AI tools and can save $${audit.results.annualSavings}/year by optimizing their stack.`;
    const url = `${process.env.CLIENT_URL || 'http://localhost:5173'}/report/${audit.shareId}`;

    // Check if it's a bot/crawler
    const ua = req.headers['user-agent'] || '';
    const isCrawler = /bot|crawler|spider|facebook|twitter|linkedin|slack|discord|telegram|whatsapp/i.test(ua);

    if (isCrawler) {
      res.send(`<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${url}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
</head>
<body>
  <h1>${title}</h1>
  <p>${description}</p>
</body>
</html>`);
    } else {
      res.redirect(url);
    }
  } catch (err) {
    res.status(500).send('Error');
  }
});

module.exports = router;
