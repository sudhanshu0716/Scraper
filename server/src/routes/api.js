import express from 'express';
import { 
  getAllJobs,
  deleteJob,
  createJob
} from '../controllers/jobController.js';
import { 
  scrapeInternshala, 
  fetchRemotiveJobs,
  generateMockJobs,
  fetchArbeitnowJobs,
  fetchWeWorkRemotelyJobs
} from '../services/scraperService.js';

const router = express.Router();

// --- Jobs Retrieval & Management Routes ---
router.get('/jobs', getAllJobs);
router.post('/jobs', createJob);
router.delete('/jobs/:id', deleteJob);

// --- Manual Scraper Control triggers ---
router.post('/admin/scrape/internshala', async (req, res) => {
  try {
    const result = await scrapeInternshala();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/scrape/remotive', async (req, res) => {
  try {
    const result = await fetchRemotiveJobs();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/scrape/arbeitnow', async (req, res) => {
  try {
    const result = await fetchArbeitnowJobs();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/scrape/weworkremotely', async (req, res) => {
  try {
    const result = await fetchWeWorkRemotelyJobs();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/admin/scrape/mock', async (req, res) => {
  try {
    const result = await generateMockJobs();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
