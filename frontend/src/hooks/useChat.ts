'use client';

import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useMutation } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';
import { chatApi } from '../lib/api';
import {
  sessionIdAtom,
  messagesAtom,
  isLoadingAtom,
  inputAtom,
  errorAtom,
  patientContextAtom,
  selectedMessageIndexAtom,
} from '../store/atoms';
import { Message } from '../types';

export function useChat() {
  const [sessionId, setSessionId] = useAtom(sessionIdAtom);
  const [messages, setMessages] = useAtom(messagesAtom);
  const [isLoading, setIsLoading] = useAtom(isLoadingAtom);
  const [input, setInput] = useAtom(inputAtom);
  const [error, setError] = useAtom(errorAtom);
  const patientContext = useAtomValue(patientContextAtom);
  const setSelectedMessageIndex = useSetAtom(selectedMessageIndexAtom);

  const mutation = useMutation({
    mutationFn: chatApi.sendMessage,
    onMutate: () => {
      setIsLoading(true);
      setError(null);
    },
    onSuccess: (res, variables) => {
      const data = res.data;

      // Ensure session is persisted
      if (!sessionId) setSessionId(data.sessionId);

      const assistantMessage: Message = {
        id: uuidv4(),
        role: 'assistant',
        content: data.response.rawText,
        response: data.response,
        publications: data.publications,
        clinicalTrials: data.clinicalTrials,
        queryUsed: data.queryUsed,
        stats: data.stats,
        createdAt: new Date(),
      };

      setMessages(prev => {
        const updated = [...prev, assistantMessage];
        setSelectedMessageIndex(updated.length - 1);
        return updated;
      });
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || err.message || 'Something went wrong.';
      setError(msg);
    },
    onSettled: () => setIsLoading(false),
  });

  const sendMessage = async (messageText?: string) => {
    const text = (messageText ?? input).trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: text,
      createdAt: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');

    let currentSessionId = sessionId;
    if (!currentSessionId) {
      try {
        const res = await chatApi.createSession();
        currentSessionId = res.data.sessionId;
        setSessionId(currentSessionId);
      } catch {
        currentSessionId = uuidv4();
        setSessionId(currentSessionId);
      }
    }

    mutation.mutate({
      sessionId: currentSessionId,
      message: text,
      patientName: patientContext.patientName || undefined,
      disease: patientContext.disease || undefined,
      location: patientContext.location || undefined,
    });
  };

  const clearSession = () => {
    setSessionId(null);
    setMessages([]);
    setInput('');
    setError(null);
    setSelectedMessageIndex(null);
  };

  return { sendMessage, clearSession, isLoading, error, messages, input, setInput };
}
