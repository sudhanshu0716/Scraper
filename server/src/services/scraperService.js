import axios from 'axios';
import * as cheerio from 'cheerio';
import Job from '../models/Job.js';

// User Agents to mimic real browsers
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1',
];

const getRandomUserAgent = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

// Helper to clean descriptions
const cleanHTML = (html) => {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ') // Strip tags
    .replace(/\s+/g, ' ')     // Normalize spacing
    .trim();
};

/**
 * Scrapes Internshala for fresh jobs/internships
 */
export const scrapeInternshala = async () => {
  const url = 'https://internshala.com/jobs';
  console.log(`[Scraper] Launching Internshala scraping at: ${url}`);
  
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://www.google.com/',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);
    const jobs = [];

    $('.individual_internship').each((i, element) => {
      // Limit to 15 jobs per run
      if (jobs.length >= 15) return false;

      try {
        const title = $(element).find('.job-title-href').text().trim();
        const company = $(element).find('.company-name').text().trim();
        const location = $(element).find('.locations span').text().trim() || 'Remote';
        
        // Extract salary
        const salary = $(element).find('.desktop').first().text().trim() || 'Unpaid / Undisclosed';
        
        // Find links
        const relativeLink = $(element).find('.job-title-href').attr('href') || '';
        const applyLink = relativeLink.startsWith('http') 
          ? relativeLink 
          : `https://internshala.com${relativeLink}`;

        // Fallback title / company safety check
        if (!title || !company) return;

        // Skills
        const skills = [];
        $(element).find('.job_skill').each((j, el) => {
          skills.push($(el).text().trim());
        });
        const requirements = skills.length > 0 ? `Skills: ${skills.join(', ')}` : 'Self-motivation, Core domain knowledge, Problem Solving';

        // Description
        const descText = $(element).find('.about_job .text').text().trim();
        const jobDescription = descText || `Opportunity for a ${title} position at ${company}. Work location: ${location}. Stipend/Salary details: ${salary}. Please click apply to view the full details on the Internshala portal.`;

        jobs.push({
          title,
          company,
          location,
          salary,
          description: jobDescription,
          requirements,
          applyLink,
          source: 'Internshala',
          logo: 'https://internshala.com/static/images/common/new_internshala_logo.svg',
          postedAt: new Date(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        });
      } catch (err) {
        console.error('[Scraper] Error parsing Internshala card: ', err.message);
      }
    });

    console.log(`[Scraper] Successfully parsed ${jobs.length} jobs from Internshala.`);
    
    // Save to database (upsert based on Title + Company to avoid duplicates)
    let savedCount = 0;
    for (const job of jobs) {
      const existing = await Job.findOne({ title: job.title, company: job.company });
      if (!existing) {
        await Job.create(job);
        savedCount++;
      }
    }

    return { success: true, count: savedCount, totalParsed: jobs.length };
  } catch (error) {
    console.error('[Scraper] Internshala Scraping Failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Fetches real remote jobs from Remotive Public API
 */
export const fetchRemotiveJobs = async () => {
  const url = 'https://remotive.com/api/remote-jobs?limit=50';
  console.log(`[Scraper] Aggregating jobs from Remotive API: ${url}`);

  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
      },
      timeout: 10000,
    });

    if (!response.data || !response.data.jobs) {
      throw new Error('Invalid response format from Remotive API');
    }

    const apiJobs = response.data.jobs;
    let savedCount = 0;

    for (const job of apiJobs) {
      const existing = await Job.findOne({ 
        $or: [
          { title: job.title, company: job.company_name },
          { applyLink: job.url }
        ]
      });

      if (!existing) {
        const cleanDesc = cleanHTML(job.description);
        await Job.create({
          title: job.title,
          company: job.company_name,
          location: job.candidate_required_location || 'Remote',
          salary: job.salary || 'Competitive',
          description: cleanDesc.slice(0, 800) + (cleanDesc.length > 800 ? '...' : ''),
          requirements: job.tags ? `Tags/Skills: ${job.tags.join(', ')}` : 'Tech Skills, Communication',
          applyLink: job.url,
          source: 'Remotive',
          logo: job.company_logo || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=120&h=120&q=80',
          postedAt: job.publication_date ? new Date(job.publication_date) : new Date(),
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        });
        savedCount++;
      }
    }

    console.log(`[Scraper] Successfully integrated ${savedCount} new jobs from Remotive.`);
    return { success: true, count: savedCount, totalParsed: apiJobs.length };
  } catch (error) {
    console.error('[Scraper] Remotive API Fetch Failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Fetches jobs from Arbeitnow public JSON API
 */
export const fetchArbeitnowJobs = async () => {
  const url = 'https://www.arbeitnow.com/api/job-board-api';
  console.log(`[Scraper] Aggregating jobs from Arbeitnow API: ${url}`);

  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
      },
      timeout: 10000,
    });

    if (!response.data || !response.data.data) {
      throw new Error('Invalid response format from Arbeitnow API');
    }

    const apiJobs = response.data.data;
    const items = [];

    for (const job of apiJobs) {
      // Limit to 40 jobs per run
      if (items.length >= 40) break;

      const cleanDesc = cleanHTML(job.description);

      items.push({
        title: job.title,
        company: job.company_name,
        location: job.location || (job.remote ? 'Remote' : 'Europe'),
        salary: job.salary || 'Competitive',
        description: cleanDesc.slice(0, 800) + (cleanDesc.length > 800 ? '...' : ''),
        requirements: job.tags ? `Tags: ${job.tags.join(', ')}` : 'Tech Skills, Communication',
        applyLink: job.url,
        source: 'Arbeitnow',
        logo: 'https://images.unsplash.com/photo-1542744094-3a31f103e35f?auto=format&fit=crop&w=120&h=120&q=80',
        postedAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days
      });
    }

    let savedCount = 0;
    for (const job of items) {
      const existing = await Job.findOne({
        $or: [
          { title: job.title, company: job.company },
          { applyLink: job.applyLink }
        ]
      });

      if (!existing) {
        await Job.create(job);
        savedCount++;
      }
    }

    console.log(`[Scraper] Successfully integrated ${savedCount} new jobs from Arbeitnow.`);
    return { success: true, count: savedCount, totalParsed: items.length };
  } catch (error) {
    console.error('[Scraper] Arbeitnow API Fetch Failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Fetches remote jobs from We Work Remotely RSS Feed
 */
export const fetchWeWorkRemotelyJobs = async () => {
  const url = 'https://weworkremotely.com/remote-jobs.rss';
  console.log(`[Scraper] Aggregating jobs from We Work Remotely RSS: ${url}`);

  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data, { xmlMode: true });
    const items = [];
    
    $('item').each((i, el) => {
      // Limit to 40 jobs per run
      if (items.length >= 40) return false;

      const titleText = $(el).find('title').text().trim();
      const applyLink = $(el).find('link').text().trim();
      const rawDesc = $(el).find('description').text().trim();
      const pubDate = $(el).find('pubDate').text().trim();

      if (!titleText || !applyLink) return;

      let company = 'We Work Remotely';
      let title = titleText;
      if (titleText.includes(':')) {
        const parts = titleText.split(':');
        company = parts[0].trim();
        title = parts.slice(1).join(':').trim();
      }

      const cleanDesc = cleanHTML(rawDesc);

      items.push({
        title,
        company,
        location: 'Remote',
        salary: 'Competitive',
        description: cleanDesc.slice(0, 800) + (cleanDesc.length > 800 ? '...' : ''),
        requirements: 'Tech Skills, Communication, Remote Workspace',
        applyLink,
        source: 'We Work Remotely',
        logo: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=120&h=120&q=80',
        postedAt: pubDate ? new Date(pubDate) : new Date(),
        expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days
      });
    });

    let savedCount = 0;
    for (const job of items) {
      const existing = await Job.findOne({
        $or: [
          { title: job.title, company: job.company },
          { applyLink: job.applyLink }
        ]
      });

      if (!existing) {
        await Job.create(job);
        savedCount++;
      }
    }

    console.log(`[Scraper] Successfully integrated ${savedCount} new jobs from We Work Remotely.`);
    return { success: true, count: savedCount, totalParsed: items.length };
  } catch (error) {
    console.error('[Scraper] We Work Remotely RSS Fetch Failed:', error.message);
    return { success: false, error: error.message };
  }
};


/**
 * Fallback Mock generator for development in case of network outages or bans
 */
export const generateMockJobs = async () => {
  console.log('[Scraper] Generating high-quality mock jobs as fallback...');
  const mocks = [
    {
      title: 'Frontend Developer (React)',
      company: 'Vercel Inc.',
      location: 'Remote (US/India)',
      salary: '$80,000 - $120,000',
      description: 'We are looking for a passionate Frontend Developer to build beautiful user interfaces using React, Next.js, and TailwindCSS. You will work on optimizing web performance, creating reusable components, and designing high-fidelity layouts.',
      requirements: 'Skills: React, JavaScript, HTML, CSS, Next.js, Framer Motion, Git, responsive layouts.',
      applyLink: 'https://vercel.com/careers',
      source: 'Indeed (Mock)',
      logo: 'https://assets.vercel.com/image/upload/front/favicon/vercel/180x180.png',
    },
    {
      title: 'Full Stack Engineer',
      company: 'Stripe',
      location: 'Bangalore, KA',
      salary: '₹18,00,000 - ₹24,00,000',
      description: 'Join the API integration team at Stripe. You will build and scale secure transaction pipelines, integrate third-party payment endpoints, and manage Node.js/Mongoose databases for developer products.',
      requirements: 'Skills: Node.js, Express, MongoDB, Mongoose, RESTful APIs, security configurations, JWT.',
      applyLink: 'https://stripe.com/jobs',
      source: 'LinkedIn (Mock)',
      logo: 'https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=120&h=120&q=80',
    },
    {
      title: 'UI/UX Design Intern',
      company: 'Canva',
      location: 'Mumbai (Hybrid)',
      salary: '₹35,000/month',
      description: 'Figma layout designer wanted for Canva creative workspace. You will collaborate on core designs, conduct user research, and build interactive Figma prototypes for templates and mobile apps.',
      requirements: 'Skills: Figma, Design Systems, Typography, color theory, Wireframing, mobile responsive layouts.',
      applyLink: 'https://canva.com/careers',
      source: 'Internshala (Mock)',
      logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&h=120&q=80',
    },
  ];

  let savedCount = 0;
  for (const job of mocks) {
    const existing = await Job.findOne({ title: job.title, company: job.company });
    if (!existing) {
      await Job.create({
        ...job,
        postedAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      });
      savedCount++;
    }
  }

  return { success: true, count: savedCount };
};
