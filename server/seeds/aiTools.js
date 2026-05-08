require('dotenv').config();
const mongoose = require('mongoose');
const AiTool = require('../models/AiTool');

const tools = [
  {
    name: 'ChatGPT',
    vendor: 'OpenAI',
    category: 'LLM Chat',
    icon: '🤖',
    plans: [
      { name: 'Free', pricePerSeat: 0, features: ['GPT-4o mini', 'Limited messages'], bestFor: ['Casual use'] },
      { name: 'Plus', pricePerSeat: 20, features: ['GPT-4o', 'DALL-E', 'Advanced Voice', 'Deep Research'], bestFor: ['Regular users', 'Content Creation'] },
      { name: 'Pro', pricePerSeat: 200, features: ['Unlimited access', 'o1-pro', '1M context'], bestFor: ['Power users', 'Research'], maxTeamSize: 1 },
      { name: 'Team', pricePerSeat: 25, features: ['Workspace', 'Admin console', 'Higher limits'], bestFor: ['Small teams'] },
      { name: 'Enterprise', pricePerSeat: 60, features: ['SSO', 'Custom models', 'Unlimited'], bestFor: ['Large organizations'] }
    ],
    alternatives: ['Claude', 'Perplexity', 'Gemini']
  },
  {
    name: 'Claude',
    vendor: 'Anthropic',
    category: 'LLM Chat',
    icon: '🧠',
    plans: [
      { name: 'Free', pricePerSeat: 0, features: ['Sonnet access', 'Limited messages'], bestFor: ['Casual use'] },
      { name: 'Pro', pricePerSeat: 20, features: ['Opus access', '5x capacity', 'Projects'], bestFor: ['Regular users', 'Software Development'] },
      { name: 'Max 5x', pricePerSeat: 100, features: ['5x Pro capacity', 'Priority'], bestFor: ['Heavy users'] },
      { name: 'Max 20x', pricePerSeat: 200, features: ['20x Pro capacity', 'Agentic coding'], bestFor: ['Power users', 'Software Development'] },
      { name: 'Team', pricePerSeat: 28, features: ['Workspace', 'Admin', 'Higher limits'], bestFor: ['Small teams'] }
    ],
    alternatives: ['ChatGPT', 'Perplexity', 'Gemini']
  },
  {
    name: 'GitHub Copilot',
    vendor: 'GitHub / Microsoft',
    category: 'Code Assistant',
    icon: '👨‍💻',
    plans: [
      { name: 'Individual', pricePerSeat: 10, features: ['Code completions', 'Chat', 'Multi-model'], bestFor: ['Solo developers'] },
      { name: 'Business', pricePerSeat: 19, features: ['Organization management', 'Policy controls'], bestFor: ['Dev teams'] },
      { name: 'Enterprise', pricePerSeat: 39, features: ['Fine-tuned models', 'Knowledge bases', 'SSO'], bestFor: ['Large engineering orgs'] }
    ],
    alternatives: ['Cursor', 'Codeium', 'Tabnine']
  },
  {
    name: 'Cursor',
    vendor: 'Cursor Inc',
    category: 'Code Assistant',
    icon: '⌨️',
    plans: [
      { name: 'Hobby', pricePerSeat: 0, features: ['Limited completions', 'Basic chat'], bestFor: ['Trying it out'] },
      { name: 'Pro', pricePerSeat: 20, features: ['Unlimited completions', 'Fast requests', 'GPT-4 & Claude'], bestFor: ['Professional developers'] },
      { name: 'Business', pricePerSeat: 40, features: ['Team management', 'Centralized billing', 'SAML SSO'], bestFor: ['Dev teams'] }
    ],
    alternatives: ['GitHub Copilot', 'Codeium', 'Tabnine']
  },
  {
    name: 'Midjourney',
    vendor: 'Midjourney Inc',
    category: 'Image Generation',
    icon: '🎨',
    plans: [
      { name: 'Basic', pricePerSeat: 10, features: ['~200 images/mo', 'Limited GPU'], bestFor: ['Casual creators'] },
      { name: 'Standard', pricePerSeat: 30, features: ['15h Fast GPU', 'Unlimited Relax'], bestFor: ['Regular creators'] },
      { name: 'Pro', pricePerSeat: 60, features: ['30h Fast GPU', 'Stealth mode'], bestFor: ['Professional creators'] },
      { name: 'Mega', pricePerSeat: 120, features: ['60h Fast GPU', 'Maximum concurrency'], bestFor: ['Studios', 'Agencies'], maxTeamSize: 3 }
    ],
    alternatives: ['DALL-E', 'Stable Diffusion', 'Leonardo AI']
  },
  {
    name: 'DALL-E',
    vendor: 'OpenAI',
    category: 'Image Generation',
    icon: '🖼️',
    plans: [
      { name: 'Via ChatGPT Plus', pricePerSeat: 20, features: ['Included in ChatGPT Plus', 'Text-to-image'], bestFor: ['ChatGPT users'] },
      { name: 'API Pay-as-you-go', pricePerSeat: 15, features: ['API access', 'Bulk generation'], bestFor: ['Developers'] }
    ],
    alternatives: ['Midjourney', 'Stable Diffusion', 'Leonardo AI']
  },
  {
    name: 'Jasper',
    vendor: 'Jasper AI',
    category: 'Content Writing',
    icon: '✍️',
    plans: [
      { name: 'Creator', pricePerSeat: 49, features: ['SEO mode', 'Brand voice', 'Templates'], bestFor: ['Solo marketers'] },
      { name: 'Pro', pricePerSeat: 69, features: ['Collaboration', 'AI image gen', 'Analytics'], bestFor: ['Marketing teams'] },
      { name: 'Business', pricePerSeat: 125, features: ['Custom workflows', 'API', 'SSO'], bestFor: ['Enterprise marketing'] }
    ],
    alternatives: ['ChatGPT', 'Copy.ai', 'Grammarly']
  },
  {
    name: 'Grammarly',
    vendor: 'Grammarly Inc',
    category: 'Writing Assistant',
    icon: '📝',
    plans: [
      { name: 'Free', pricePerSeat: 0, features: ['Basic grammar', 'Spelling', 'Punctuation'], bestFor: ['Basic writing'] },
      { name: 'Premium', pricePerSeat: 12, features: ['Tone detection', 'Plagiarism', 'Rewrites'], bestFor: ['Professional writing'] },
      { name: 'Business', pricePerSeat: 15, features: ['Style guides', 'Brand tones', 'Analytics'], bestFor: ['Teams'] }
    ],
    alternatives: ['Jasper', 'ProWritingAid', 'Hemingway']
  },
  {
    name: 'Notion AI',
    vendor: 'Notion',
    category: 'Productivity',
    icon: '📋',
    plans: [
      { name: 'AI Add-on', pricePerSeat: 10, features: ['AI writing', 'Summaries', 'Autofill'], bestFor: ['Notion users'] }
    ],
    alternatives: ['ChatGPT', 'Copilot for Microsoft 365']
  },
  {
    name: 'Copilot for Microsoft 365',
    vendor: 'Microsoft',
    category: 'Productivity',
    icon: '🪟',
    plans: [
      { name: 'Pro', pricePerSeat: 20, features: ['Word', 'Excel', 'PowerPoint AI', 'Outlook'], bestFor: ['Individual professionals'] },
      { name: 'Business', pricePerSeat: 30, features: ['Teams integration', 'Admin controls'], bestFor: ['SMBs'] },
      { name: 'Enterprise', pricePerSeat: 30, features: ['SSO', 'Compliance', 'Graph grounding'], bestFor: ['Enterprise'] }
    ],
    alternatives: ['Notion AI', 'Google Duet AI']
  },
  {
    name: 'Synthesia',
    vendor: 'Synthesia',
    category: 'Video Generation',
    icon: '🎬',
    plans: [
      { name: 'Starter', pricePerSeat: 22, features: ['10 min/mo video', '90+ avatars'], bestFor: ['Beginners'] },
      { name: 'Creator', pricePerSeat: 67, features: ['30 min/mo video', 'Custom avatars'], bestFor: ['Content creators'] },
      { name: 'Enterprise', pricePerSeat: 200, features: ['Unlimited video', 'API', 'SSO'], bestFor: ['Large teams'] }
    ],
    alternatives: ['Runway', 'HeyGen', 'D-ID']
  },
  {
    name: 'Runway',
    vendor: 'Runway ML',
    category: 'Video Generation',
    icon: '🎥',
    plans: [
      { name: 'Basic', pricePerSeat: 12, features: ['125 credits/mo', 'Gen-2 video'], bestFor: ['Hobbyists'] },
      { name: 'Standard', pricePerSeat: 28, features: ['625 credits/mo', 'Upscale', 'Green screen'], bestFor: ['Regular creators'] },
      { name: 'Pro', pricePerSeat: 76, features: ['2250 credits/mo', 'Unlimited projects'], bestFor: ['Professionals'] },
      { name: 'Unlimited', pricePerSeat: 188, features: ['Unlimited generations', 'Priority'], bestFor: ['Studios'] }
    ],
    alternatives: ['Synthesia', 'Pika', 'HeyGen']
  },
  {
    name: 'Otter.ai',
    vendor: 'Otter.ai',
    category: 'Meeting Assistant',
    icon: '🦦',
    plans: [
      { name: 'Basic', pricePerSeat: 0, features: ['300 min/mo', 'AI summaries'], bestFor: ['Light use'] },
      { name: 'Pro', pricePerSeat: 17, features: ['1200 min/mo', 'Action items', 'Search'], bestFor: ['Professionals'] },
      { name: 'Business', pricePerSeat: 40, features: ['6000 min/mo', 'Admin', 'CRM integration'], bestFor: ['Teams'] }
    ],
    alternatives: ['Fireflies.ai', 'Fathom', 'tl;dv']
  },
  {
    name: 'Fireflies.ai',
    vendor: 'Fireflies',
    category: 'Meeting Assistant',
    icon: '🔥',
    plans: [
      { name: 'Free', pricePerSeat: 0, features: ['800 min storage', 'AI summaries'], bestFor: ['Light use'] },
      { name: 'Pro', pricePerSeat: 18, features: ['8000 min', 'Action items', 'CRM sync'], bestFor: ['Sales reps'] },
      { name: 'Business', pricePerSeat: 29, features: ['Unlimited', 'Custom vocabulary', 'API'], bestFor: ['Teams'] }
    ],
    alternatives: ['Otter.ai', 'Fathom', 'tl;dv']
  },
  {
    name: 'Perplexity',
    vendor: 'Perplexity AI',
    category: 'Research',
    icon: '🔍',
    plans: [
      { name: 'Free', pricePerSeat: 0, features: ['Limited Pro searches', 'Basic answers'], bestFor: ['Casual research'] },
      { name: 'Pro', pricePerSeat: 20, features: ['600 Pro searches/day', 'File uploads', 'API credits'], bestFor: ['Researchers', 'Analysts'] }
    ],
    alternatives: ['ChatGPT', 'Claude', 'Google Gemini']
  },
  {
    name: 'Leonardo AI',
    vendor: 'Leonardo',
    category: 'Image Generation',
    icon: '🎭',
    plans: [
      { name: 'Free', pricePerSeat: 0, features: ['150 tokens/day', 'Basic models'], bestFor: ['Trying it out'] },
      { name: 'Apprentice', pricePerSeat: 12, features: ['8500 tokens/mo', 'Priority'], bestFor: ['Hobbyists'] },
      { name: 'Artisan', pricePerSeat: 30, features: ['25000 tokens/mo', 'Custom models'], bestFor: ['Professionals'] },
      { name: 'Maestro', pricePerSeat: 60, features: ['60000 tokens/mo', 'API access'], bestFor: ['Studios'] }
    ],
    alternatives: ['Midjourney', 'DALL-E', 'Stable Diffusion']
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stackaudit');
    console.log('Connected to MongoDB');

    await AiTool.deleteMany({});
    console.log('Cleared existing tools');

    await AiTool.insertMany(tools);
    console.log(`Seeded ${tools.length} AI tools`);

    await mongoose.disconnect();
    console.log('Done!');
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
