import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from '@/repositories/uiDataRepository';
import { db } from '../firebase';

export function useAtlasChat() {
  const { user, activeRole } = useAuth();
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const memoryRef = useRef(null);

  // Subscribe to persistent session in Firestore
  useEffect(() => {
    if (!user?.uid) return;

    const messagesRef = collection(db, 'users', user.uid, 'atlas_sessions', 'latest', 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setMessages(msgs);
      },
      (error) => {
        if (error?.code === 'permission-denied') {
          console.warn('[useAtlasChat] Chat history subscription not permitted for current user.');
          return;
        }
        console.warn('[useAtlasChat] Error in chat messages listener:', error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const sendMessage = async (text, contextData = null) => {
    if (!text.trim() || !user?.uid) return;

    setIsProcessing(true);
    const messagesRef = collection(db, 'users', user.uid, 'atlas_sessions', 'latest', 'messages');

    await addDoc(messagesRef, {
      role: 'user',
      text,
      createdAt: serverTimestamp()
    });

    try {
      const historyPayload = messages.slice(-14).map((m) => ({
        sender: m.role === 'user' ? 'user' : 'ai',
        text: m.text || m.content || '',
      }));

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: contextData
            ? `Context Data: ${JSON.stringify(contextData)}\n\nUser Question: ${text}`
            : text,
          context: {
            pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
            currentUser: { uid: user.uid, email: user.email, role: activeRole || 'doctor' },
            contextAnchor: contextData || null,
          },
          history: historyPayload,
          memory: memoryRef.current,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Atlas AI request failed');
      if (data?.memory) memoryRef.current = data.memory;

      await addDoc(messagesRef, {
        role: 'atlas',
        text: data?.reply || 'No response received.',
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Atlas Chat Error:', error);
      await addDoc(messagesRef, {
        role: 'atlas',
        text: 'I encountered an error processing your request.',
        isError: true,
        createdAt: serverTimestamp()
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    messages,
    sendMessage,
    isProcessing
  };
}
