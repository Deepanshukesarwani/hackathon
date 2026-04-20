export interface Publication {
  title: string;
  abstract: string;
  authors: string[];
  year: number;
  source: 'PubMed' | 'OpenAlex';
  url: string;
  score?: number;
  citationCount?: number;
}

export interface ClinicalTrial {
  title: string;
  status: string;
  eligibility: string;
  locations: string[];
  contact: string;
  nctId: string;
  url: string;
  score?: number;
}

export interface StructuredResponse {
  conditionOverview: string;
  researchInsights: string;
  clinicalTrialsSummary: string;
  recommendations: string;
  rawText: string;
}

export interface ChatStats {
  totalPublicationsFetched: number;
  totalTrialsFetched: number;
  publicationsShown: number;
  trialsShown: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  response?: StructuredResponse;
  publications?: Publication[];
  clinicalTrials?: ClinicalTrial[];
  queryUsed?: string;
  stats?: ChatStats;
  createdAt: Date;
}

export interface PatientContext {
  patientName: string;
  disease: string;
  location: string;
}

export interface SendMessagePayload {
  sessionId?: string;
  message: string;
  patientName?: string;
  disease?: string;
  location?: string;
}

export interface SendMessageResponse {
  sessionId: string;
  response: StructuredResponse;
  publications: Publication[];
  clinicalTrials: ClinicalTrial[];
  queryUsed: string;
  stats: ChatStats;
}
