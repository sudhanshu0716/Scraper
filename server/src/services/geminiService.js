import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('[Gemini Service] GEMINI_API_KEY not configured. Falling back to local rule-based match engine.');
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
};

/**
 * Extracts skills and experience summary from raw resume text
 */
export const parseResumeText = async (resumeText) => {
  const genAI = getGeminiClient();
  
  if (!genAI) {
    return localRuleBasedParse(resumeText);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      You are an expert ATS (Applicant Tracking System) parser. Analyze the following raw text extracted from a resume and extract the key details as JSON. 
      Do not include any Markdown syntax outside of the raw JSON itself. The JSON response must have exactly this shape:
      {
        "skills": ["Skill1", "Skill2", ...],
        "experience": "Short 2-3 sentence summary of work experience and qualifications"
      }
      
      Resume Text:
      ${resumeText}
    `;

    const result = await model.generateContent(prompt);
    const textResponse = result.response.text().trim();
    
    // Clean JSON response (sometimes Gemini wraps JSON in ```json ... ```)
    const jsonStr = textResponse.replace(/```json|```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error('[Gemini Service] Parse Resume Text Failed:', error.message);
    return localRuleBasedParse(resumeText);
  }
};

/**
 * Matches user's resume against job requirements to calculate selection probability
 */
export const analyzeMatch = async (resumeText, jobTitle, jobCompany, jobDesc, jobReq) => {
  const genAI = getGeminiClient();

  if (!genAI) {
    return localRuleBasedMatch(resumeText, `${jobTitle} ${jobDesc} ${jobReq}`);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      Analyze the candidate's resume text against the job details provided below. Determine the probability of selection (High, Medium, or Low) and give a brief matching summary.
      Response must be formatted exactly as JSON. Do not include markdown code block styling.
      JSON structure:
      {
        "score": 0-100,
        "selectionChance": "High" | "Medium" | "Low",
        "explanation": "Short 2-sentence explanation of the selection chance, highlighting matched skills and major gaps."
      }

      Candidate Resume Text:
      ${resumeText}

      Job Details:
      Title: ${jobTitle}
      Company: ${jobCompany}
      Description: ${jobDesc}
      Requirements: ${jobReq}
    `;

    const result = await model.generateContent(prompt);
    const textResponse = result.response.text().trim();
    const jsonStr = textResponse.replace(/```json|```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error('[Gemini Service] Analyze Match Failed:', error.message);
    return localRuleBasedMatch(resumeText, `${jobTitle} ${jobDesc} ${jobReq}`);
  }
};

// --- FALLBACK LOGIC ---

const COMMON_SKILLS = [
  'react', 'node', 'express', 'mongodb', 'mongoose', 'javascript', 'typescript', 
  'python', 'java', 'sql', 'figma', 'html', 'css', 'tailwind', 'git', 'github', 
  'aws', 'docker', 'graphql', 'rest api', 'c++', 'photoshop'
];

function localRuleBasedParse(text) {
  const lowercaseText = text.toLowerCase();
  const matchedSkills = [];
  
  COMMON_SKILLS.forEach(skill => {
    if (lowercaseText.includes(skill)) {
      // Capitalize first letter for visual neatness
      matchedSkills.push(skill.toUpperCase());
    }
  });

  return {
    skills: matchedSkills.length > 0 ? matchedSkills : ['Communication', 'Problem Solving'],
    experience: 'Parsed locally: candidate resume containing skills ' + matchedSkills.join(', ') + '.'
  };
}

function localRuleBasedMatch(resumeText, jobText) {
  const resLower = resumeText.toLowerCase();
  const jobLower = jobText.toLowerCase();
  
  let matches = 0;
  const matchedList = [];
  
  COMMON_SKILLS.forEach(skill => {
    if (resLower.includes(skill) && jobLower.includes(skill)) {
      matches++;
      matchedList.push(skill.toUpperCase());
    }
  });

  let selectionChance = 'Low';
  let score = 20;

  if (matches >= 5) {
    selectionChance = 'High';
    score = 85;
  } else if (matches >= 2) {
    selectionChance = 'Medium';
    score = 55;
  }

  return {
    score,
    selectionChance,
    explanation: `Local scan matched keywords: [${matchedList.join(', ')}]. Selection probability is determined as ${selectionChance} based on core technical alignment.`
  };
}
