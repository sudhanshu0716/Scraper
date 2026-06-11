import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './src/config/db.js';
import apiRoutes from './src/routes/api.js';
import Job from './src/models/Job.js';
import { 
  scrapeInternshala, 
  fetchRemotiveJobs,
  fetchArbeitnowJobs,
  fetchWeWorkRemotelyJobs
} from './src/services/scraperService.js';

// Load environment variables
dotenv.config();

// Connect to Database
connectDB().then(() => {
  // Run sync job on startup
  runSyncJob();
  // Set interval to run sync every 6 hours
  setInterval(runSyncJob, 1 * 60 * 60 * 1000); // Every 1 hour
});

async function runSyncJob() {
  console.log(`[Sync] Starting automated job sync & cleanup...`);
  try {
    const purgeRes = await Job.deleteMany({ expiresAt: { $lte: new Date() } });
    if (purgeRes.deletedCount > 0) {
      console.log(`[Sync] Purged ${purgeRes.deletedCount} expired jobs.`);
    }

    const intRes = await scrapeInternshala();
    console.log(`[Sync] Internshala Scrape: Added ${intRes.count || 0} jobs (Parsed: ${intRes.totalParsed || 0}).`);

    const remRes = await fetchRemotiveJobs();
    console.log(`[Sync] Remotive API Scrape: Added ${remRes.count || 0} jobs (Parsed: ${remRes.totalParsed || 0}).`);

    const arbRes = await fetchArbeitnowJobs();
    console.log(`[Sync] Arbeitnow API Scrape: Added ${arbRes.count || 0} jobs (Parsed: ${arbRes.totalParsed || 0}).`);

    const wwrRes = await fetchWeWorkRemotelyJobs();
    console.log(`[Sync] We Work Remotely RSS Scrape: Added ${wwrRes.count || 0} jobs (Parsed: ${wwrRes.totalParsed || 0}).`);
    
    console.log(`[Sync] Automated sync completed at ${new Date().toLocaleTimeString()}.`);
  } catch (err) {
    console.error(`[Sync] Error during automated job sync:`, err.message);
  }
}

const app = express();

// Standard middlewares
app.use(cors());
app.use(express.json());

// Main API Routes
app.use('/api', apiRoutes);

// Root Health Route
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    service: 'Jobsy Core Backend Service',
    timestamp: new Date(),
  });
});

// Custom Error Handler
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[Server] Jobsy backend service running on port ${PORT}`);
});
