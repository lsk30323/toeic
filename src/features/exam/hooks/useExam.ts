import { useExamStore } from '../store';
import { generateQuestion, getAICoachFeedback } from '../../../lib/gemini';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../contexts/AuthContext';
import { useState } from 'react';

export function useExam() {
  const { user } = useAuth();
  const store = useExamStore();
  const [loading, setLoading] = useState(false);

  const startExam = async () => {
    setLoading(true);
    try {
      // Generate 5 questions (2 LC, 3 RC)
      const q1 = await generateQuestion('LC');
      const q2 = await generateQuestion('LC');
      const q3 = await generateQuestion('RC');
      const q4 = await generateQuestion('RC');
      const q5 = await generateQuestion('RC');
      
      store.startExam([q1, q2, q3, q4, q5]);
    } catch (error) {
      console.error("Exam Start Error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const finishExam = async () => {
    const { questions, answers } = store;
    
    // Calculate score
    let correctCount = 0;
    answers.forEach((ans, i) => {
      if (ans === questions[i].answer) correctCount++;
    });
    
    const finalScore = Math.round((correctCount / questions.length) * 990);
    
    try {
      const feedback = await getAICoachFeedback(finalScore, 990);
      store.finishExam(finalScore, feedback);

      if (user) {
        await addDoc(collection(db, 'exam_results'), {
          userId: user.uid,
          score: finalScore,
          type: 'Practice',
          createdAt: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error("Exam Finish Error:", error);
      store.finishExam(finalScore, "피드백을 불러오는 중 오류가 발생했습니다.");
    }
  };

  return {
    ...store,
    loading,
    startExam,
    finishExam
  };
}
