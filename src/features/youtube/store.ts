import { create } from 'zustand';
import { YoutubeVideo } from '../../lib/youtube';
import { Question } from '../../lib/gemini';

interface YoutubeState {
  query: string;
  loading: boolean;
  error: string | null;
  videos: YoutubeVideo[];
  selectedVideo: YoutubeVideo | null;

  questionLoading: boolean;
  question: Question | null;
  selectedAnswer: number | null;
  showExplanation: boolean;

  setQuery: (query: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setVideos: (videos: YoutubeVideo[]) => void;
  setSelectedVideo: (video: YoutubeVideo | null) => void;

  setQuestionLoading: (loading: boolean) => void;
  setQuestion: (question: Question | null) => void;
  setSelectedAnswer: (idx: number | null) => void;
  setShowExplanation: (show: boolean) => void;

  resetQuestion: () => void;
  reset: () => void;
}

const INITIAL_QUESTION_STATE = {
  questionLoading: false,
  question: null,
  selectedAnswer: null,
  showExplanation: false,
};

export const useYoutubeStore = create<YoutubeState>((set) => ({
  query: '',
  loading: false,
  error: null,
  videos: [],
  selectedVideo: null,
  ...INITIAL_QUESTION_STATE,

  setQuery: (query) => set({ query }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setVideos: (videos) => set({ videos }),
  setSelectedVideo: (selectedVideo) => set({ selectedVideo, ...INITIAL_QUESTION_STATE }),

  setQuestionLoading: (questionLoading) => set({ questionLoading }),
  setQuestion: (question) => set({ question }),
  setSelectedAnswer: (selectedAnswer) => set({ selectedAnswer }),
  setShowExplanation: (showExplanation) => set({ showExplanation }),

  resetQuestion: () => set({ ...INITIAL_QUESTION_STATE }),
  reset: () =>
    set({
      query: '',
      loading: false,
      error: null,
      videos: [],
      selectedVideo: null,
      ...INITIAL_QUESTION_STATE,
    }),
}));
