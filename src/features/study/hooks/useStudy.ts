import { useRef, useEffect } from 'react';
import { useStudyStore } from '../store';
import { generateQuestion, generateTTS } from '../../../lib/gemini';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../contexts/AuthContext';

export function useStudy() {
  const { user } = useAuth();
  const store = useStudyStore();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const playAudio = () => {
    if (!store.audioUrl) return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    } else {
      audioRef.current = new Audio(store.audioUrl);
      audioRef.current.play();
    }
  };

  const fetchQuestion = async (type: 'LC' | 'RC') => {
    store.setLoading(true);
    store.setAnswer(null);
    store.setShowExplanation(false);
    store.setAudioUrl(null);
    
    // Stop current audio if any
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    
    try {
      const q = await generateQuestion(type);
      store.setQuestion(q);
      
      if (type === 'LC' && q.script) {
        const audio = await generateTTS(q.script);
        store.setAudioUrl(audio);
      }
    } catch (error) {
      console.error("Study Fetch Error:", error);
    } finally {
      store.setLoading(false);
    }
  };

  const handleAnswer = async (index: number) => {
    if (store.selectedAnswer !== null) return;
    store.setAnswer(index);
    store.setShowExplanation(true);

    if (index !== store.question?.answer && user && store.question) {
      // Save to wrong answers
      try {
        await addDoc(collection(db, 'wrong_answers'), {
          userId: user.uid,
          ...store.question,
          reviewCount: 0,
          nextReviewDate: new Date().toISOString(),
          createdAt: new Date().toISOString()
        });
      } catch (error) {
        console.error("Error saving wrong answer:", error);
      }
    }
  };

  return {
    ...store,
    fetchQuestion,
    handleAnswer,
    playAudio
  };
}
