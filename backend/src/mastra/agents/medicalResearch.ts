import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import { Publication, ClinicalTrial } from '../../models/Conversation';

const ollamaProvider = createOpenAI({
  baseURL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1',
  apiKey: 'ollama',
});

export interface ChatContext {
  patientName?: string;
  disease?: string;
  location?: string;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ResearchResult {
  conditionOverview: string;
  researchInsights: string;
  clinicalTrialsSummary: string;
  recommendations: string;
  rawText: string;
  publications: Publication[];
  clinicalTrials: ClinicalTrial[];
  queryUsed: string;
}

// Medical synonyms for smarter query expansion
const MEDICAL_SYNONYMS: Record<string, string[]> = {
  'parkinson': ['Parkinson\'s disease', 'PD', 'parkinsonism', 'dopaminergic'],
  'alzheimer': ['Alzheimer\'s disease', 'AD', 'dementia', 'amyloid', 'tau'],
  'cancer': ['carcinoma', 'oncology', 'tumor', 'malignancy', 'neoplasm'],
  'lung cancer': ['NSCLC', 'SCLC', 'pulmonary carcinoma', 'lung neoplasm'],
  'diabetes': ['diabetes mellitus', 'T2DM', 'T1DM', 'hyperglycemia', 'insulin resistance'],
  'heart disease': ['cardiovascular disease', 'coronary artery disease', 'CAD', 'cardiac'],
  'stroke': ['cerebrovascular accident', 'CVA', 'ischemic stroke', 'hemorrhagic stroke'],
  'depression': ['major depressive disorder', 'MDD', 'depressive disorder', 'antidepressant'],
  'hypertension': ['high blood pressure', 'HTN', 'antihypertensive'],
  'dbs': ['deep brain stimulation', 'neuromodulation', 'brain stimulator'],
  'deep brain stimulation': ['DBS', 'neuromodulation', 'subthalamic nucleus'],
};

export function buildExpandedQuery(userMessage: string, context: ChatContext): string {
  const parts: string[] = [];
  const lowerMsg = userMessage.toLowerCase();

  // Always start with disease context if present
  if (context.disease) {
    parts.push(context.disease);
    // Add synonyms for the disease
    for (const [key, synonyms] of Object.entries(MEDICAL_SYNONYMS)) {
      if (context.disease.toLowerCase().includes(key)) {
        parts.push(...synonyms.slice(0, 2));
        break;
      }
    }
  }

  // Add the user message if it doesn't duplicate disease context
  if (!context.disease || !lowerMsg.includes(context.disease.toLowerCase())) {
    parts.push(userMessage);
  }

  // Expand any medical terms in the user message
  for (const [key, synonyms] of Object.entries(MEDICAL_SYNONYMS)) {
    if (lowerMsg.includes(key) && !parts.some(p => p.toLowerCase().includes(synonyms[0].toLowerCase()))) {
      parts.push(synonyms[0]);
    }
  }

  // Deduplicate while preserving order
  const seen = new Set<string>();
  const unique = parts.filter(p => {
    const k = p.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return unique.join(' ').trim();
}

export async function generateResearchResponse(
  userMessage: string,
  context: ChatContext,
  publications: Publication[],
  clinicalTrials: ClinicalTrial[],
  expandedQuery: string
): Promise<ResearchResult> {
  const model = process.env.OLLAMA_MODEL || 'llama3.1:8b';

  const pubContext = publications
    .slice(0, 8)
    .map((p, i) =>
      `[PUB${i + 1}] "${p.title}" (${p.source}, ${p.year})\nAuthors: ${p.authors.slice(0, 3).join(', ')}\nAbstract: ${p.abstract.slice(0, 400)}\nURL: ${p.url}`
    )
    .join('\n\n');

  const trialContext = clinicalTrials
    .slice(0, 6)
    .map((t, i) =>
      `[TRIAL${i + 1}] "${t.title}" | Status: ${t.status}\nNCT: ${t.nctId} | Locations: ${t.locations.slice(0, 2).join(', ')}\nEligibility: ${t.eligibility.slice(0, 300)}\nContact: ${t.contact}`
    )
    .join('\n\n');

  const historyText = context.conversationHistory
    .slice(-6)
    .map(m => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n');

  const systemPrompt = `You are a Medical Research Assistant. Analyze peer-reviewed publications and clinical trials to provide accurate, structured, research-backed information.

RULES:
- Never fabricate information. Base every claim on the provided research context.
- Always cite sources using [PUBn] or [TRIALn] tags.
- Be precise and clinically informative, not generic.
- If patient context is provided, personalize accordingly.
- Use clear section headers exactly as specified.`;

  const userPrompt = `${context.patientName ? `Patient: ${context.patientName}` : ''}
${context.disease ? `Disease Context: ${context.disease}` : ''}
${context.location ? `Location: ${context.location}` : ''}

Previous Conversation:
${historyText || 'None'}

User Question: "${userMessage}"

Research Publications Found (${publications.length} retrieved, top ${Math.min(publications.length, 8)} shown):
${pubContext || 'No publications retrieved.'}

Clinical Trials Found (${clinicalTrials.length} retrieved, top ${Math.min(clinicalTrials.length, 6)} shown):
${trialContext || 'No clinical trials retrieved.'}

Provide a structured response with EXACTLY these section headers:

## Condition Overview
Brief, accurate overview relevant to the question and patient context.

## Research Insights
Key findings from the publications above. Cite each claim with [PUB1], [PUB2], etc.

## Clinical Trials
Relevant ongoing/completed trials with status, location, and [TRIAL1], [TRIAL2] references.

## Personalized Recommendations
Evidence-based insights tailored to the patient. State explicitly: "For research purposes only — consult a qualified healthcare professional."

## Sources
List each cited source with: Title | Year | Platform | URL`;

  try {
    const { text } = await generateText({
      model: ollamaProvider(model),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      maxOutputTokens: 2500,
      temperature: 0.2,
    });

    const sections = parseStructuredResponse(text);

    return {
      ...sections,
      rawText: text,
      publications,
      clinicalTrials,
      queryUsed: expandedQuery,
    };
  } catch (err: any) {
    console.error('LLM generation error:', err.message);
    return buildFallbackResponse(userMessage, publications, clinicalTrials, expandedQuery);
  }
}

function parseStructuredResponse(text: string) {
  const extract = (pattern: RegExp): string => {
    const match = text.match(pattern);
    return match ? match[1].trim() : '';
  };

  return {
    conditionOverview: extract(/## Condition Overview\s*([\s\S]*?)(?=## |$)/),
    researchInsights: extract(/## Research Insights\s*([\s\S]*?)(?=## |$)/),
    clinicalTrialsSummary: extract(/## Clinical Trials\s*([\s\S]*?)(?=## |$)/),
    recommendations: extract(/## Personalized Recommendations\s*([\s\S]*?)(?=## |$)/),
  };
}

function buildFallbackResponse(
  query: string,
  publications: Publication[],
  clinicalTrials: ClinicalTrial[],
  expandedQuery: string
): ResearchResult {
  const pubSummary = publications
    .slice(0, 6)
    .map((p, i) => `**[PUB${i + 1}] ${p.title}** (${p.year}, ${p.source})\n${p.abstract.slice(0, 250)}...\n[View →](${p.url})`)
    .join('\n\n');

  const trialSummary = clinicalTrials
    .slice(0, 4)
    .map((t, i) => `**[TRIAL${i + 1}] ${t.title}**\n- Status: ${t.status.replace(/_/g, ' ')}\n- NCT: ${t.nctId}\n- Location: ${t.locations.slice(0, 2).join(', ') || 'See trial page'}\n[View →](${t.url})`)
    .join('\n\n');

  const rawText = [
    `## Condition Overview\nResearch context for: "${query}" (Query expanded to: "${expandedQuery}")`,
    `## Research Insights\n${pubSummary || 'No publications available for this query.'}`,
    `## Clinical Trials\n${trialSummary || 'No clinical trials found for this query.'}`,
    `## Personalized Recommendations\nFor research purposes only — consult a qualified healthcare professional for medical advice.`,
  ].join('\n\n');

  return {
    conditionOverview: `Research context for: "${query}"`,
    researchInsights: pubSummary || 'No publications available.',
    clinicalTrialsSummary: trialSummary || 'No clinical trials found.',
    recommendations: 'For research purposes only — consult a qualified healthcare professional for medical advice.',
    rawText,
    publications,
    clinicalTrials,
    queryUsed: expandedQuery,
  };
}
