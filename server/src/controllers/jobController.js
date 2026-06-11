import Job from '../models/Job.js';

// @desc    Get all jobs (with dynamic search, source and category filter)
// @route   GET /api/jobs
// @access  Public
export const getAllJobs = async (req, res) => {
  try {
    const { category, search, source } = req.query;
    
    // Default query: exclude expired jobs
    let query = {
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: { $gt: new Date() } }
      ]
    };

    if (source) {
      query.source = source;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    let jobs = await Job.find(query).sort({ postedAt: -1 });

    // Map categories dynamically for the UI tabs
    const categorizedJobs = jobs.map((job) => {
      const titleLower = (job.title || '').toLowerCase();
      const locLower = (job.location || '').toLowerCase();
      const requirementsLower = (job.requirements || '').toLowerCase();
      
      let jobCategory = 'Tech'; // Default
      
      if (titleLower.includes('design') || titleLower.includes('figma') || titleLower.includes('ui') || titleLower.includes('ux') || titleLower.includes('product') || titleLower.includes('creative')) {
        jobCategory = 'Design';
      } else if (titleLower.includes('intern') || requirementsLower.includes('stipend') || job.source === 'Internshala') {
        jobCategory = 'Internship';
      } else if (locLower.includes('remote') || locLower.includes('anywhere') || locLower.includes('home')) {
        jobCategory = 'Remote';
      }
      
      return {
        ...job.toObject(),
        category: jobCategory
      };
    });

    // Filter by category if requested in query parameters
    let filteredJobs = categorizedJobs;
    if (category && category !== 'All') {
      filteredJobs = categorizedJobs.filter((job) => job.category.toLowerCase() === category.toLowerCase());
    }

    res.json(filteredJobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a job manually (Admin / Dashboard)
// @route   POST /api/jobs
// @access  Public
export const createJob = async (req, res) => {
  const { title, company, location, salary, description, requirements, applyLink, source, logo } = req.body;

  try {
    const job = await Job.create({
      title,
      company,
      location,
      salary,
      description,
      requirements,
      applyLink,
      source: source || 'Manual',
      logo,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days default
    });

    res.status(201).json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a job manually from board
// @route   DELETE /api/jobs/:id
// @access  Public
export const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    await Job.findByIdAndDelete(req.params.id);
    res.json({ message: 'Job posting deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
