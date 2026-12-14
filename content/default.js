// Starting content. The site shows this until the admin panel has saved its own content,
// and falls back to it if the database cannot be reached.
const o = (t, d = '') => ({ t, d });
const svc = (id, group, icon, title, short, summary, options, extra = {}) =>
  ({ id, published: true, data: { group, icon, title, short, summary, image: '', options, inBanner: true, featured: false, ...extra } });

const services = [
  svc('chatbots', 'ai', 'chat', 'AI Chatbots', 'AI Chatbots',
    'Answer customer questions on WhatsApp and your website, day and night.', [
      o('Website Chatbot', 'Greets visitors on your site and answers their questions.'),
      o('WhatsApp Assistant', 'Replies to customers on your business WhatsApp.'),
      o('FAQ & Customer Support Bot', 'Handles the questions your staff answer every day.'),
      o('Lead Collection Chatbot', 'Takes the name, number and requirement of each enquiry.'),
      o('Appointment & Enquiry Assistant', 'Offers your free slots and confirms the booking.'),
      o('Knowledge-Base Assistant', 'Answers from your own documents, prices and rules.')
    ], { featured: true }),
  svc('voice', 'ai', 'phone', 'AI Voice Agents', 'Voice Agents',
    'Pick up calls, answer common questions and take bookings by phone.', [
      o('Call Answering Agent', 'Picks up when your staff are busy or the shop is closed.'),
      o('Appointment Booking Agent', 'Books, moves and confirms appointments on the call.'),
      o('Missed-Call Follow-up Agent', 'Calls back the customers you could not answer.'),
      o('Staff Handover Agent', 'Passes the call to your team when a person is needed.'),
      o('Reminder Call Agent', 'Reminds customers about visits, payments or events.'),
      o('Lead Qualification Agent', 'Asks new enquiries the first few questions for you.'),
      o('Feedback Call Agent', 'Calls after the visit and notes what customers say.')
    ], { featured: true }),
  svc('agents', 'ai', 'bot', 'AI Agents', 'AI Agents',
    'Multi-step work done for you: read, check, book, record and confirm.',
    ['Custom AI Agents', 'Appointment Booking', 'Enquiries to Google Sheets', 'Staff Handover Alerts', 'AI-Assisted Customer Communication'].map(t => o(t))),
  svc('automation', 'ai', 'gear', 'Automation & Social Media', 'Automation',
    'Workflows that take repetitive tasks off your desk.',
    ['Workflow Automation', 'Social Media Workflow Automation', 'Enquiry & Lead Workflows', 'Content Planning Support', 'Business Process Automation'].map(t => o(t))),
  svc('videos', 'creative', 'video', 'AI Videos & Reels', 'Videos & Reels',
    'Creative videos, short-form content and promotional visuals.',
    ['Birthday Surprise Videos', 'Anniversary & Love Story Videos', 'Wedding & Event Highlight Videos', 'AI Character & Talking Photo Videos', 'Product & Business Promotional Videos', 'Instagram Reels & YouTube Shorts', 'Festival & Devotional Videos', 'Memorial & Tribute Videos', 'Slideshow & Photo Montage Videos'].map(t => o(t))),
  svc('images', 'creative', 'image', 'AI Images & Posters', 'Images & Posters',
    'Visuals for celebrations, brands and social media.',
    ['AI Image Generation', 'Logo & Brand Creatives', 'Birthday & Celebration Posters', 'Festival & Devotional Posters', 'Business & Promotional Posters', 'Social Media Posts & Thumbnails', 'Illustrations & Activity Books'].map(t => o(t))),
  svc('songs', 'creative', 'music', 'Personalized Songs', 'Songs',
    'Songs made around names, memories and special moments.',
    ['Birthday Songs', 'Anniversary & Marriage Songs', 'Love & Proposal Songs', 'Wedding & Invitation Songs', 'Baby Welcome & Naming Ceremony Songs', 'Festival & Devotional Songs', 'Thank You, Friendship & Family Songs', 'Custom Songs for Any Occasion'].map(t => o(t))),
  svc('invitations', 'creative', 'mail', 'Invitations', 'Invitations',
    'Digital invitation cards and invitation videos for every event.',
    ['Birthday', 'Wedding & Marriage', 'Engagement', 'Housewarming / Gruhapravesam', 'Office Opening & Business Launch', 'Baby Shower / Seemantham', 'Naming Ceremony', 'Anniversary', 'Retirement & Farewell', 'School, College & Corporate Events', 'Festival, Pooja & Custom'].map(t => o(t))),
  svc('editing', 'creative', 'scissors', 'Video Editing', 'Video Editing',
    'Polished edits for memories, creators and businesses.',
    ['Reels & Shorts Editing', 'Wedding & Event Editing', 'Photo-to-Video Slideshows', 'Transitions, Effects & Titles', 'Voiceover & Music Sync', 'Color Correction & Final Export'].map(t => o(t))),
  svc('websites', 'web', 'globe', 'Websites & Landing Pages', 'Websites',
    'Responsive websites for creators, professionals and businesses.',
    ['Business Websites', 'Portfolio & Personal Websites', 'Landing Pages', 'Product & Service Pages', 'Website Redesign & Maintenance', 'Contact Forms & WhatsApp Integration', 'UI/UX Designs'].map(t => o(t))),
  svc('apps', 'web', 'mobile', 'Android Apps & Bug Fixing', 'Android Apps',
    'Native Android development, improvements and troubleshooting.',
    ['Custom Android App Development', 'Java-Based Android Apps', 'Business & Utility Apps', 'UI Implementation', 'Bug Fixing & Debugging', 'Testing & Play Store Release Support'].map(t => o(t)))
];

// Picked from the studio's Instagram: well watched, clean looking, and different kinds of work.
// Covers come from the reels themselves. Change any of this in Admin > Works.
const reels = [
  ['DdLqpEWzz7s', 'The Birth of Lord Vinayaka', 'vinayaka'],
  ['DgfzfChhAVg', 'Your Business Never Misses a Customer', 'ai-agent'],
  ['Dc6jBCzTUyj', 'Christian Wedding Invitation', 'wedding-church'],
  ['DfmLAQzR0N4', 'Bhagini Hastha Bhojanam Story', 'bhagini'],
  ['Dd1xBR8TWmV', 'Jewellery Shop Ad', 'jewellery'],
  ['Dceg_evzdGT', 'Raksha Bandhan Special', 'rakhi'],
  ['Dc2x73HRDl1', 'Why Lord Krishna Was Born', 'krishna'],
  ['Dd1ygBJTu5M', 'Interior Brand Ad', 'interior'],
  ['DddvsMhT0UO', 'Wedding Invitation Video', 'wedding-invite'],
  ['Dc9VphBzVDy', 'Memorial Tribute Video', 'tribute'],
  ['Dd3jP__z6gy', 'Birthday Giveaway Campaign', 'giveaway']
];
const works = [
  ...reels.map(([id, title, img]) => ({ id: 'work-' + img, published: true, data: { title, url: `https://www.instagram.com/reel/${id}/`, cover: `images/work-${img}.webp` } })),
  { id: 'yt-1', published: true, data: { title: 'Birthday Video for Krishna', url: 'https://youtu.be/ShvoWpXfN4I', cover: '' } }
];

const settings = {
  brand: { name: 'PRASANNA', sub: 'AI CREATIONS', logo: 'images/logo-mark.png', tagline: 'Your business never misses a customer.' },
  accent: '#D4A017',
  hero: {
    eyebrow: 'AI Agents · Automation · AI Creations',
    line1: 'AI agents that answer your customers 24/7.',
    line2: 'Creations they remember.',
    lead: 'An AI assistant that replies and books for your business while you work, and a creative studio for your videos, songs and websites.',
    button: 'Get a free AI agent demo',
    message: "Hi, I'd like a free demo of an AI agent for my business.",
    facts: ['Replies 24/7', 'English, Telugu & Hindi']
  },
  contact: { phone: '+91 80748 08009', email: 'prasannaaicreations@gmail.com', instagram: 'https://www.instagram.com/prasannaaicreations/', youtube: 'https://www.youtube.com/@PrasannaAICreations' },
  about: {
    title: 'Creativity and technology in one studio',
    text: 'We turn ideas into memorable digital experiences. Every project, from a birthday song to an AI agent, begins by understanding the purpose behind your idea.\n\nThoughtful concepts, clear communication and practical solutions for individuals, families, creators and businesses.'
  },
  marquee: {
    row1: ['Dental clinics', 'Hospitals', 'Coaching centres', 'Schools', 'Real estate', 'Salons', 'Restaurants', 'Gyms', 'Jewellery shops', 'Boutiques'],
    row2: ['Birthdays', 'Weddings', 'Engagements', 'Housewarming', 'Baby showers', 'Naming ceremonies', 'Anniversaries', 'Festivals', 'Retirements', 'Shop openings']
  },
  sections: { services: true, work: true, marquee: true, demo: true, about: true, faq: true, contact: true },
  faq: [
    { q: 'Does the AI agent reply in Telugu and Hindi?', a: 'Yes. It replies in English, Telugu and Hindi, and in the mixed Tenglish your customers really type.' },
    { q: 'Do I see the AI agent before I pay?', a: 'Yes. We set up a free demo on WhatsApp with your own questions and answers so you can try it first.' },
    { q: 'Will the agent make up prices or promises?', a: 'No. It answers only from the prices, timings and rules you give it, and hands anything else to your staff.' },
    { q: 'Can I order a song or video if I live in another city?', a: 'Yes. Everything is made and delivered online. Share your names, photographs and story on WhatsApp or email.' }
  ]
};

export const groups = { ai: 'AI Agents & Automation', creative: 'Creative Studio', web: 'Web & Apps' };
export default { settings, services, works, pages: [] };
