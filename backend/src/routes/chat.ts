import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Conversation } from '../models/Conversation';
import { fetchPubMed } from '../mastra/tools/pubmed';
import { fetchOpenAlex } from '../mastra/tools/openalex';
import { fetchClinicalTrials } from '../mastra/tools/clinicalTrials';
import { rankPublications, rankClinicalTrials } from '../utils/ranker';
import {
  buildExpandedQuery,
  generateResearchResponse,
  ChatContext,
} from '../mastra/agents/medicalResearch';

const router = Router();

// POST /api/chat/message
router.post('/message', async (req: Request, res: Response) => {
  try {
    const { sessionId, message, patientName, disease, location } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    // Get or create conversation
    let conversation = await Conversation.findOne({ sessionId });
    if (!conversation) {
      const newSessionId = sessionId || uuidv4();
      conversation = new Conversation({
        sessionId: newSessionId,
        patientName,
        disease,
        location,
        messages: [],
      });
    } else {
      // Update context if provided
      if (patientName) conversation.patientName = patientName;
      if (disease) conversation.disease = disease;
      if (location) conversation.location = location;
    }

    // Save user message
    conversation.messages.push({ role: 'user', content: message, createdAt: new Date() });

    // Build context
    const context: ChatContext = {
      patientName: conversation.patientName,
      disease: conversation.disease,
      location: conversation.location,
      conversationHistory: conversation.messages
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content })),
    };

    // Resolve effective disease — infer from history if not set
    const effectiveDisease = context.disease || inferDiseaseFromHistory(context.conversationHistory);
    const expandedQuery = buildExpandedQuery(message, { ...context, disease: effectiveDisease });

    console.log(`[Query] Original: "${message}" → Expanded: "${expandedQuery}"`);

    // Parallel fetch from all 3 sources
    const [pubmedResults, openalexResults, trialsResults] = await Promise.allSettled([
      fetchPubMed(expandedQuery, 80),
      fetchOpenAlex(expandedQuery, 100),
      fetchClinicalTrials(effectiveDisease || message, message, context.location, 60),
    ]);

    const allPublications = [
      ...(pubmedResults.status === 'fulfilled' ? pubmedResults.value : []),
      ...(openalexResults.status === 'fulfilled' ? openalexResults.value : []),
    ];

    const allTrials = trialsResults.status === 'fulfilled' ? trialsResults.value : [];

    console.log(`[Retrieval] PubMed: ${pubmedResults.status === 'fulfilled' ? pubmedResults.value.length : 0}, OpenAlex: ${openalexResults.status === 'fulfilled' ? openalexResults.value.length : 0}, Trials: ${allTrials.length}`);

    // Rank and filter
    const rankedPublications = rankPublications(allPublications, expandedQuery, 8);
    const rankedTrials = rankClinicalTrials(allTrials, expandedQuery, 6);

    // LLM synthesis
    const result = await generateResearchResponse(
      message,
      { ...context, disease: effectiveDisease },
      rankedPublications,
      rankedTrials,
      expandedQuery
    );

    // Save assistant response
    conversation.messages.push({
      role: 'assistant',
      content: result.rawText,
      metadata: {
        publications: rankedPublications,
        clinicalTrials: rankedTrials,
        queryUsed: expandedQuery,
      },
      createdAt: new Date(),
    });

    await conversation.save();

    return res.json({
      sessionId: conversation.sessionId,
      response: {
        conditionOverview: result.conditionOverview,
        researchInsights: result.researchInsights,
        clinicalTrialsSummary: result.clinicalTrialsSummary,
        recommendations: result.recommendations,
        rawText: result.rawText,
      },
      publications: rankedPublications,
      clinicalTrials: rankedTrials,
      queryUsed: expandedQuery,
      stats: {
        totalPublicationsFetched: allPublications.length,
        totalTrialsFetched: allTrials.length,
        publicationsShown: rankedPublications.length,
        trialsShown: rankedTrials.length,
      },
    });
  } catch (err: any) {
    console.error('Chat error:', err);
    return res.status(500).json({ error: 'Internal server error.', detail: err.message });
  }
});

// GET /api/chat/history/:sessionId
router.get('/history/:sessionId', async (req: Request, res: Response) => {
  try {
    const conversation = await Conversation.findOne({ sessionId: req.params.sessionId });
    if (!conversation) return res.status(404).json({ error: 'Session not found.' });
    return res.json(conversation);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/session
router.post('/session', async (_req: Request, res: Response) => {
  const sessionId = uuidv4();
  return res.json({ sessionId });
});

// GET /api/chat/sessions
router.get('/sessions', async (_req: Request, res: Response) => {
  try {
    const sessions = await Conversation.find({}, { sessionId: 1, patientName: 1, disease: 1, updatedAt: 1, 'messages': { $slice: -1 } })
      .sort({ updatedAt: -1 })
      .limit(20);
    return res.json(sessions);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

function inferDiseaseFromHistory(history: Array<{ role: string; content: string }>): string {
  const diseaseKeywords = ['cancer', 'diabetes', 'parkinson', 'alzheimer', 'disease', 'syndrome', 'disorder', 'infection'];
  for (const msg of [...history].reverse()) {
    if (msg.role === 'user') {
      const lower = msg.content.toLowerCase();
      for (const kw of diseaseKeywords) {
        if (lower.includes(kw)) {
          const words = msg.content.split(/\s+/);
          const idx = words.findIndex(w => w.toLowerCase().includes(kw));
          return words.slice(Math.max(0, idx - 1), idx + 2).join(' ');
        }
      }
    }
  }
  return '';
}

export default router;
