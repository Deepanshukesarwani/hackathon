import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/medical-research-assistant';
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}
