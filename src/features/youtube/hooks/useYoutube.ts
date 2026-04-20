import { useYoutubeStore } from '../store';
import { searchYoutubeVideos, YoutubeVideo } from '../../../lib/youtube';
import { generateQuestionFromVideo } from '../../../lib/gemini';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../contexts/AuthContext';

export function useYoutube() {
  const { user } = useAuth();
  const store = useYoutubeStore();

  const searchVideos = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    store.setLoading(true);
    store.setError(null);
    store.setVideos([]);
    store.setSelectedVideo(null);

    try {
      const videos = await searchYoutubeVideos(trimmed, { maxResults: 12 });
      store.setVideos(videos);
      if (videos.length === 0) {
        store.setError('검색 결과가 없습니다. 다른 키워드로 시도해보세요.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      store.setError(message);
    } finally {
      store.setLoading(false);
    }
  };

  const selectVideo = (video: YoutubeVideo) => {
    store.setSelectedVideo(video);
  };

  const generateQuestion = async () => {
    const video = store.selectedVideo;
    if (!video) return;

    store.setQuestionLoading(true);
    store.setQuestion(null);
    store.setSelectedAnswer(null);
    store.setShowExplanation(false);

    try {
      const q = await generateQuestionFromVideo(
        video.title,
        video.channelTitle,
        video.description
      );
      store.setQuestion(q);
    } catch (error) {
      console.error('Video question generation failed:', error);
      store.setError('문제 생성에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      store.setQuestionLoading(false);
    }
  };

  const answerQuestion = async (index: number) => {
    if (store.selectedAnswer !== null) return;
    store.setSelectedAnswer(index);
    store.setShowExplanation(true);

    if (user && store.question && index !== store.question.answer) {
      try {
        await addDoc(collection(db, 'wrong_answers'), {
          userId: user.uid,
          ...store.question,
          reviewCount: 0,
          nextReviewDate: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          source: 'youtube',
          videoId: store.selectedVideo?.id ?? null,
        });
      } catch (error) {
        console.error('Error saving wrong answer:', error);
      }
    }
  };

  return {
    ...store,
    searchVideos,
    selectVideo,
    generateQuestion,
    answerQuestion,
  };
}
