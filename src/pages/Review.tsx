import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Loader2, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface WrongAnswer {
  id: string;
  type: string;
  question: string;
  script?: string;
  options: string[];
  answer: number;
  explanation: string;
  reviewCount: number;
}

export default function Review() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<WrongAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    if (!user) return;

    const fetchWrongAnswers = async () => {
      try {
        const q = query(collection(db, 'wrong_answers'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WrongAnswer[];
        // Shuffle
        setQuestions(data.sort(() => Math.random() - 0.5));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'wrong_answers');
      } finally {
        setLoading(false);
      }
    };

    fetchWrongAnswers();
  }, [user]);

  const currentQuestion = questions[currentIndex];

  const handleAnswer = async (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    setShowExplanation(true);

    if (index === currentQuestion.answer) {
      // Correct! Update review count or remove if mastered
      try {
        const newCount = currentQuestion.reviewCount + 1;
        if (newCount >= 3) {
          // Mastered, remove from wrong answers
          await deleteDoc(doc(db, 'wrong_answers', currentQuestion.id));
        } else {
          await updateDoc(doc(db, 'wrong_answers', currentQuestion.id), {
            reviewCount: newCount,
            nextReviewDate: new Date(Date.now() + 86400000 * newCount).toISOString() // Spaced repetition simple logic
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `wrong_answers/${currentQuestion.id}`);
      }
    }
  };

  const nextQuestion = () => {
    setSelectedAnswer(null);
    setShowExplanation(false);
    setCurrentIndex(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-100 text-center">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">복습할 오답이 없습니다!</h2>
        <p className="text-gray-500">훌륭합니다. 계속해서 새로운 문제를 풀어보세요.</p>
      </div>
    );
  }

  if (currentIndex >= questions.length) {
    return (
      <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-100 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">오늘의 복습 완료!</h2>
        <p className="text-gray-500 mb-6">모든 오답을 한 번씩 확인했습니다.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
        >
          다시 복습하기
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">오답 노트 복습</h1>
          <p className="text-sm md:text-base text-gray-500 mt-1">틀렸던 문제를 다시 풀어보며 완벽하게 익히세요.</p>
        </div>
        <div className="w-full sm:w-auto px-4 py-2 bg-gray-100 rounded-lg font-bold text-gray-700 text-center text-sm md:text-base">
          {currentIndex + 1} / {questions.length}
        </div>
      </div>

      <div className="bg-white p-5 md:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-6 md:space-y-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-wider">
            {currentQuestion.type}
          </span>
          <span className="text-xs md:text-sm text-gray-500 font-medium">
            복습 횟수: {currentQuestion.reviewCount} / 3
          </span>
        </div>

        <div className="text-base md:text-lg font-medium text-gray-900">
          {currentQuestion.question}
        </div>

        <div className="space-y-2 md:space-y-3">
          {currentQuestion.options.map((opt, i) => {
            const isSelected = selectedAnswer === i;
            const isCorrect = currentQuestion.answer === i;
            const showStatus = showExplanation;

            return (
              <button
                key={i}
                onClick={() => handleAnswer(i)}
                disabled={selectedAnswer !== null}
                className={cn(
                  "w-full text-left p-3 md:p-4 rounded-xl border-2 transition-all flex items-center justify-between text-sm md:text-base",
                  !showStatus && "border-gray-100 hover:border-blue-200 hover:bg-blue-50",
                  showStatus && isCorrect && "border-green-500 bg-green-50",
                  showStatus && isSelected && !isCorrect && "border-red-500 bg-red-50",
                  showStatus && !isSelected && !isCorrect && "border-gray-100 opacity-50"
                )}
              >
                <span className="flex-1 pr-2"><span className="font-bold mr-2 md:mr-3 text-gray-400">{(i + 10).toString(36).toUpperCase()}.</span> {opt}</span>
                {showStatus && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />}
                {showStatus && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />}
              </button>
            );
          })}
        </div>

        {showExplanation && (
          <div className="mt-6 md:mt-8 space-y-4 md:space-y-6">
            <div className="p-4 md:p-6 bg-blue-50 rounded-xl border border-blue-100">
              <h4 className="font-bold text-blue-900 mb-2 text-sm md:text-base">해설</h4>
              <p className="text-blue-800 mb-4 text-sm md:text-base">{currentQuestion.explanation}</p>
              
              {currentQuestion.script && (
                <>
                  <h4 className="font-bold text-blue-900 mb-2 mt-4 text-sm md:text-base">스크립트</h4>
                  <p className="text-blue-800 whitespace-pre-wrap text-sm md:text-base">{currentQuestion.script}</p>
                </>
              )}
            </div>
            
            <button
              onClick={nextQuestion}
              className="w-full py-3 md:py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-colors text-sm md:text-base"
            >
              다음 문제로
            </button>
          </div>
        )}
      </div>
    </div>

  );
}
