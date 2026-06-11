import pdfParse from 'pdf-parse';
import User from '../models/User.js';
import Job from '../models/Job.js';
import { parseResumeText, analyzeMatch } from '../services/geminiService.js';

// @desc    Upload and parse resume file
// @route   POST /api/resume/upload
// @access  Private
export const uploadResume = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  try {
    let extractedText = '';
    const fileMime = req.file.mimetype;

    if (fileMime === 'application/pdf') {
      // Parse PDF file
      const pdfData = await pdfParse(req.file.buffer);
      extractedText = pdfData.text;
    } else if (fileMime === 'text/plain') {
      // Parse text file
      extractedText = req.file.buffer.toString('utf-8');
    } else {
      return res.status(400).json({ message: 'Unsupported file format. Please upload a PDF or plain text resume.' });
    }

    if (!extractedText || extractedText.trim().length === 0) {
      return res.status(400).json({ message: 'Could not extract text from the uploaded file.' });
    }

    // Call AI parsing service
    const parsedData = await parseResumeText(extractedText);

    // Save details to current user
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.resume = {
      fileName: req.file.originalname,
      text: extractedText,
      parsedSkills: parsedData.skills || [],
      parsedExperience: parsedData.experience || '',
      uploadedAt: new Date(),
    };

    await user.save();

    res.json({
      message: 'Resume uploaded and analyzed successfully',
      resume: {
        fileName: user.resume.fileName,
        parsedSkills: user.resume.parsedSkills,
        parsedExperience: user.resume.parsedExperience,
        uploadedAt: user.resume.uploadedAt,
      },
    });
  } catch (error) {
    console.error('[Resume Controller] Upload Failed:', error);
    res.status(500).json({ message: error.message || 'Error occurred during resume parsing.' });
  }
};

// @desc    Analyze match probability for a specific job card
// @route   GET /api/resume/match/:jobId
// @access  Private
export const getJobMatchAnalysis = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || !user.resume || !user.resume.text) {
      return res.status(400).json({ 
        hasResume: false,
        message: 'Please upload a resume in the Profile tab first to see selection probability.' 
      });
    }

    const job = await Job.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Call AI matching analysis service
    const analysis = await analyzeMatch(
      user.resume.text,
      job.title,
      job.company,
      job.description,
      job.requirements
    );

    res.json({
      hasResume: true,
      ...analysis
    });
  } catch (error) {
    console.error('[Resume Controller] Match analysis failed:', error);
    res.status(500).json({ message: error.message });
  }
};
