import mongoose, { Schema, Document } from 'mongoose';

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

export interface IMessage {
  role: 'user' | 'assistant';
  content: string;
  metadata?: {
    publications?: Publication[];
    clinicalTrials?: ClinicalTrial[];
    queryUsed?: string;
  };
  createdAt: Date;
}

export interface IConversation extends Document {
  sessionId: string;
  patientName?: string;
  disease?: string;
  location?: string;
  messages: IMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  metadata: {
    publications: [Schema.Types.Mixed],
    clinicalTrials: [Schema.Types.Mixed],
    queryUsed: String,
  },
  createdAt: { type: Date, default: Date.now },
});

const ConversationSchema = new Schema<IConversation>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    patientName: String,
    disease: String,
    location: String,
    messages: [MessageSchema],
  },
  { timestamps: true }
);

export const Conversation = mongoose.model<IConversation>('Conversation', ConversationSchema);
