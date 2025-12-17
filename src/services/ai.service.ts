/**
 * HireFlow AI - AI Service
 * Handles all AI operations using OpenAI API
 * 
 * Features:
 * - OpenAI GPT-4 integration (falls back to simulation if no API key)
 * - Retry logic for AI failures
 * - Structured, deterministic prompts
 */

import type {
  ParsedResume,
  ExtractedSkills,
  Skill,
  InterviewQuestion,
  AnswerEvaluation,
  FinalReport,
  HiringDecision,
} from './types'

// Check for OpenAI API key
const OPENAI_API_KEY = process.env.OPENAI_API_KEY
const USE_REAL_AI = !!OPENAI_API_KEY

// Simulated delay for demo purposes
const SIMULATED_DELAY_MS = 1500

async function simulateDelay(ms: number = SIMULATED_DELAY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Retry wrapper for AI calls
async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error | null = null
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error as Error
      console.log(`AI operation failed (attempt ${attempt}/${maxRetries}): ${lastError.message}`)
      
      if (attempt < maxRetries) {
        await simulateDelay(delayMs * attempt)
      }
    }
  }
  
  throw new Error(`AI operation failed after ${maxRetries} retries: ${lastError?.message}`)
}

// OpenAI API call helper
async function callOpenAI(prompt: string, systemPrompt?: string): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured')
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`OpenAI API error: ${error}`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}

/**
 * Parse resume text into structured sections
 */
export async function parseResume(
  candidateId: string,
  resumeText: string
): Promise<ParsedResume> {
  return withRetry(async () => {
    if (USE_REAL_AI) {
      const prompt = `Parse this resume into structured sections. Return ONLY valid JSON:

Resume:
${resumeText}

Return JSON in this exact format:
{
  "summary": "brief professional summary",
  "experience": ["experience item 1", "experience item 2"],
  "education": ["education item 1"],
  "certifications": ["cert 1", "cert 2"]
}`;

      const result = await callOpenAI(prompt, 'You are a resume parser. Return only valid JSON, no markdown.')
      
      try {
        const parsed = JSON.parse(result.replace(/```json\n?|\n?```/g, ''))
        return {
          candidateId,
          sections: {
            summary: parsed.summary || '',
            experience: parsed.experience || [],
            education: parsed.education || [],
            certifications: parsed.certifications || [],
          },
          rawText: resumeText,
          parsedAt: new Date().toISOString(),
        }
      } catch {
        // Fall back to simulation if parsing fails
      }
    }

    // Simulated parsing
    await simulateDelay()
    
    const lines = resumeText.split('\n').filter(l => l.trim())
    const sections = {
      summary: '',
      experience: [] as string[],
      education: [] as string[],
      certifications: [] as string[],
    }
    
    let currentSection = 'summary'
    
    for (const line of lines) {
      const lowerLine = line.toLowerCase()
      
      if (lowerLine.includes('experience') || lowerLine.includes('work history')) {
        currentSection = 'experience'
        continue
      } else if (lowerLine.includes('education') || lowerLine.includes('degree')) {
        currentSection = 'education'
        continue
      } else if (lowerLine.includes('certification') || lowerLine.includes('certificate')) {
        currentSection = 'certifications'
        continue
      }
      
      if (currentSection === 'summary') {
        sections.summary += (sections.summary ? ' ' : '') + line
      } else {
        sections[currentSection].push(line.trim())
      }
    }
    
    return {
      candidateId,
      sections,
      rawText: resumeText,
      parsedAt: new Date().toISOString(),
    }
  })
}

/**
 * Extract skills from parsed resume using AI
 */
export async function extractSkills(
  candidateId: string,
  parsedResume: ParsedResume
): Promise<ExtractedSkills> {
  return withRetry(async () => {
    if (USE_REAL_AI) {
      const prompt = `Analyze this resume and extract skills with proficiency levels.

Resume:
${parsedResume.rawText}

Return JSON in this exact format:
{
  "technicalSkills": [
    {"name": "TypeScript", "level": "advanced", "confidence": 0.9}
  ],
  "softSkills": [
    {"name": "Leadership", "level": "intermediate", "confidence": 0.8}
  ],
  "overallScore": 75
}

Levels: beginner, intermediate, advanced, expert
Confidence: 0.0 to 1.0
Overall score: 0-100 based on skill breadth and depth`;

      const result = await callOpenAI(prompt, 'You are a technical recruiter AI. Return only valid JSON.')
      
      try {
        const parsed = JSON.parse(result.replace(/```json\n?|\n?```/g, ''))
        return {
          candidateId,
          technicalSkills: parsed.technicalSkills || [],
          softSkills: parsed.softSkills || [],
          overallScore: Math.min(100, Math.max(0, parsed.overallScore || 50)),
          extractedAt: new Date().toISOString(),
        }
      } catch {
        // Fall back to simulation
      }
    }

    // Simulated extraction
    await simulateDelay()
    
    const resumeText = parsedResume.rawText.toLowerCase()
    const technicalSkills: Skill[] = []
    const softSkills: Skill[] = []
    
    const techKeywords: Record<string, Skill> = {
      'typescript': { name: 'TypeScript', level: 'advanced', confidence: 0.9 },
      'javascript': { name: 'JavaScript', level: 'advanced', confidence: 0.9 },
      'react': { name: 'React', level: 'intermediate', confidence: 0.85 },
      'node': { name: 'Node.js', level: 'intermediate', confidence: 0.85 },
      'python': { name: 'Python', level: 'intermediate', confidence: 0.85 },
      'sql': { name: 'SQL', level: 'intermediate', confidence: 0.8 },
      'aws': { name: 'AWS', level: 'intermediate', confidence: 0.8 },
      'docker': { name: 'Docker', level: 'intermediate', confidence: 0.75 },
      'kubernetes': { name: 'Kubernetes', level: 'beginner', confidence: 0.7 },
      'git': { name: 'Git', level: 'advanced', confidence: 0.9 },
    }
    
    for (const [keyword, skill] of Object.entries(techKeywords)) {
      if (resumeText.includes(keyword)) {
        technicalSkills.push(skill)
      }
    }
    
    const softKeywords: Record<string, Skill> = {
      'leadership': { name: 'Leadership', level: 'intermediate', confidence: 0.8 },
      'communication': { name: 'Communication', level: 'advanced', confidence: 0.85 },
      'team': { name: 'Team Collaboration', level: 'advanced', confidence: 0.9 },
      'problem solving': { name: 'Problem Solving', level: 'advanced', confidence: 0.85 },
    }
    
    for (const [keyword, skill] of Object.entries(softKeywords)) {
      if (resumeText.includes(keyword)) {
        softSkills.push(skill)
      }
    }
    
    const techScore = Math.min(technicalSkills.length * 10, 50)
    const softScore = Math.min(softSkills.length * 8, 30)
    const experienceBonus = parsedResume.sections.experience.length >= 3 ? 20 : 10
    const overallScore = Math.min(techScore + softScore + experienceBonus, 100)
    
    return {
      candidateId,
      technicalSkills,
      softSkills,
      overallScore,
      extractedAt: new Date().toISOString(),
    }
  })
}

/**
 * Generate role-specific interview questions using AI
 */
export async function generateInterviewQuestions(
  sessionId: string,
  role: string,
  skills: ExtractedSkills
): Promise<InterviewQuestion[]> {
  return withRetry(async () => {
    if (USE_REAL_AI) {
      const skillNames = skills.technicalSkills.map(s => s.name).join(', ')
      
      const prompt = `Generate 5 interview questions for a ${role} position.
Candidate has these skills: ${skillNames || 'general software development'}

Return JSON array with exactly 5 questions:
[
  {
    "questionText": "question here",
    "category": "technical|behavioral|situational",
    "difficulty": "easy|medium|hard",
    "expectedTopics": ["topic1", "topic2"]
  }
]

Include: 2 technical, 2 behavioral, 1 situational question.`;

      const result = await callOpenAI(prompt, 'You are an expert technical interviewer. Return only valid JSON array.')
      
      try {
        const parsed = JSON.parse(result.replace(/```json\n?|\n?```/g, ''))
        return parsed.map((q: any, i: number) => ({
          id: `${sessionId}-q${i + 1}`,
          sessionId,
          questionText: q.questionText,
          category: q.category || 'technical',
          difficulty: q.difficulty || 'medium',
          expectedTopics: q.expectedTopics || [],
          order: i + 1,
        }))
      } catch {
        // Fall back to simulation
      }
    }

    // Simulated questions
    await simulateDelay()
    
    const skillNames = skills.technicalSkills.map(s => s.name).slice(0, 3)
    
    return [
      {
        id: `${sessionId}-q1`,
        sessionId,
        questionText: `Tell me about a challenging project where you used ${skillNames[0] || 'your primary skills'}. What was the problem, your approach, and the outcome?`,
        category: 'technical',
        difficulty: 'medium',
        expectedTopics: ['problem identification', 'solution design', 'implementation', 'results'],
        order: 1,
      },
      {
        id: `${sessionId}-q2`,
        sessionId,
        questionText: `How do you approach debugging complex issues in production systems? Walk me through your methodology.`,
        category: 'technical',
        difficulty: 'hard',
        expectedTopics: ['debugging tools', 'systematic approach', 'root cause analysis', 'prevention'],
        order: 2,
      },
      {
        id: `${sessionId}-q3`,
        sessionId,
        questionText: `Describe a time when you had a disagreement with a team member about a technical decision. How did you handle it?`,
        category: 'behavioral',
        difficulty: 'medium',
        expectedTopics: ['conflict resolution', 'communication', 'collaboration', 'compromise'],
        order: 3,
      },
      {
        id: `${sessionId}-q4`,
        sessionId,
        questionText: `Tell me about a time when you had to learn a new technology quickly. What was your approach?`,
        category: 'behavioral',
        difficulty: 'easy',
        expectedTopics: ['learning strategy', 'resourcefulness', 'adaptability', 'time management'],
        order: 4,
      },
      {
        id: `${sessionId}-q5`,
        sessionId,
        questionText: `Imagine you're leading a project and realize halfway through that the initial architecture won't scale. What would you do?`,
        category: 'situational',
        difficulty: 'hard',
        expectedTopics: ['risk assessment', 'stakeholder communication', 'decision making', 'technical leadership'],
        order: 5,
      },
    ]
  })
}

/**
 * Evaluate an interview answer using AI
 */
export async function evaluateAnswer(
  question: InterviewQuestion,
  answerText: string
): Promise<AnswerEvaluation> {
  return withRetry(async () => {
    if (USE_REAL_AI) {
      const prompt = `Evaluate this interview answer:

Question: ${question.questionText}
Category: ${question.category}
Expected Topics: ${question.expectedTopics.join(', ')}

Candidate's Answer: ${answerText}

Return JSON:
{
  "score": 0-100,
  "feedback": "overall assessment",
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["area 1", "area 2"],
  "topicsCovered": ["topic1", "topic2"]
}`;

      const result = await callOpenAI(prompt, 'You are an expert interviewer evaluating answers. Be fair but thorough. Return only valid JSON.')
      
      try {
        const parsed = JSON.parse(result.replace(/```json\n?|\n?```/g, ''))
        return {
          questionId: question.id,
          score: Math.min(100, Math.max(0, parsed.score || 50)),
          feedback: parsed.feedback || 'No feedback available',
          strengths: parsed.strengths || [],
          improvements: parsed.improvements || [],
          topicsCovered: parsed.topicsCovered || [],
          evaluatedAt: new Date().toISOString(),
        }
      } catch {
        // Fall back to simulation
      }
    }

    // Simulated evaluation
    await simulateDelay()
    
    const answerLower = answerText.toLowerCase()
    const wordCount = answerText.split(/\s+/).length
    
    let score = 50
    
    if (wordCount > 100) score += 15
    else if (wordCount > 50) score += 10
    else if (wordCount < 20) score -= 15
    
    const topicsCovered: string[] = []
    for (const topic of question.expectedTopics) {
      const topicWords = topic.toLowerCase().split(' ')
      if (topicWords.some(word => answerLower.includes(word))) {
        topicsCovered.push(topic)
        score += 10
      }
    }
    
    const starIndicators = ['situation', 'task', 'action', 'result', 'outcome', 'learned']
    const hasStructure = starIndicators.filter(i => answerLower.includes(i)).length >= 2
    if (hasStructure) score += 10
    
    score = Math.min(Math.max(score, 0), 100)
    
    const strengths: string[] = []
    const improvements: string[] = []
    
    if (wordCount > 50) strengths.push('Provided detailed response')
    if (hasStructure) strengths.push('Well-structured answer using STAR method')
    if (topicsCovered.length >= 2) strengths.push(`Covered key topics: ${topicsCovered.join(', ')}`)
    
    if (wordCount < 50) improvements.push('Could provide more detail and examples')
    if (!hasStructure) improvements.push('Consider using STAR method for structuring responses')
    if (topicsCovered.length < 2) improvements.push('Address more of the expected topic areas')
    
    let feedback: string
    if (score >= 80) feedback = 'Excellent response demonstrating deep understanding and clear communication.'
    else if (score >= 60) feedback = 'Good answer with solid examples. Some areas could be expanded.'
    else if (score >= 40) feedback = 'Adequate response but could benefit from more specific examples.'
    else feedback = 'Response needs more depth and structure.'
    
    return {
      questionId: question.id,
      score,
      feedback,
      strengths,
      improvements,
      topicsCovered,
      evaluatedAt: new Date().toISOString(),
    }
  })
}

/**
 * Generate final hiring report with decision
 */
export async function generateFinalReport(
  candidateId: string,
  resumeScore: number,
  evaluations: AnswerEvaluation[]
): Promise<FinalReport> {
  return withRetry(async () => {
    const interviewScore = evaluations.length > 0
      ? Math.round(evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length)
      : 0
    
    const overallScore = Math.round(resumeScore * 0.4 + interviewScore * 0.6)
    
    let decision: HiringDecision
    if (overallScore >= 75) decision = 'hire'
    else if (overallScore >= 50) decision = 'maybe'
    else decision = 'reject'

    if (USE_REAL_AI) {
      const strengths = [...new Set(evaluations.flatMap(e => e.strengths))]
      const weaknesses = [...new Set(evaluations.flatMap(e => e.improvements))]
      
      const prompt = `Generate a hiring report summary.

Resume Score: ${resumeScore}/100
Interview Score: ${interviewScore}/100
Overall Score: ${overallScore}/100
Decision: ${decision.toUpperCase()}

Strengths: ${strengths.join(', ')}
Areas for improvement: ${weaknesses.join(', ')}

Return JSON:
{
  "summary": "2-3 sentence executive summary",
  "recommendations": ["action item 1", "action item 2", "action item 3"]
}`;

      try {
        const result = await callOpenAI(prompt, 'You are an HR director writing a candidate assessment. Return only valid JSON.')
        const parsed = JSON.parse(result.replace(/```json\n?|\n?```/g, ''))
        
        return {
          id: `report-${candidateId}-${Date.now()}`,
          candidateId,
          resumeScore,
          interviewScore,
          overallScore,
          decision,
          summary: parsed.summary || `Candidate scored ${overallScore}/100 overall.`,
          detailedFeedback: {
            strengths,
            weaknesses,
            recommendations: parsed.recommendations || [],
          },
          generatedAt: new Date().toISOString(),
        }
      } catch {
        // Fall back to simulation
      }
    }

    // Simulated report
    await simulateDelay()
    
    const strengths = [...new Set(evaluations.flatMap(e => e.strengths))]
    const weaknesses = [...new Set(evaluations.flatMap(e => e.improvements))]
    
    const summaries: Record<HiringDecision, string> = {
      hire: `Strong candidate with an overall score of ${overallScore}/100. Resume demonstrates solid experience (${resumeScore}/100) and interview performance was impressive (${interviewScore}/100). Recommend proceeding to offer stage.`,
      maybe: `Candidate shows potential with an overall score of ${overallScore}/100. Resume score: ${resumeScore}/100, Interview score: ${interviewScore}/100. Consider for a second interview.`,
      reject: `Candidate did not meet requirements with an overall score of ${overallScore}/100. Resume score: ${resumeScore}/100, Interview score: ${interviewScore}/100.`,
    }
    
    const recommendations: string[] = decision === 'hire'
      ? ['Schedule final interview with hiring manager', 'Prepare competitive offer package', 'Begin reference checks']
      : decision === 'maybe'
      ? ['Consider for alternative positions', 'Schedule technical deep-dive', 'Evaluate cultural fit']
      : ['Send respectful rejection email', 'Keep in talent pool', 'Provide feedback if requested']
    
    return {
      id: `report-${candidateId}-${Date.now()}`,
      candidateId,
      resumeScore,
      interviewScore,
      overallScore,
      decision,
      summary: summaries[decision],
      detailedFeedback: {
        strengths,
        weaknesses,
        recommendations,
      },
      generatedAt: new Date().toISOString(),
    }
  })
}
