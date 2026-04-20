import React, { useState } from 'react';
import { Loader2, Search, Youtube as YoutubeIcon, Sparkles, CheckCircle2, XCircle, ExternalLink } from 'lucide-react';
import { useYoutube } from '../features/youtube/hooks/useYoutube';
import { youtubeEmbedUrl, youtubeWatchUrl } from '../lib/youtube';
import { cn } from '../lib/utils';

const QUICK_QUERIES = [
  'TOEIC listening practice',
  'Business English conversation',
  'English news for learners',
  'Daily English vocabulary',
];

export default function YoutubePage() {
  const {
    query,
    loading,
    error,
    videos,
    selectedVideo,
    question,
    questionLoading,
    selectedAnswer,
    showExplanation,
    setQuery,
    searchVideos,
    selectVideo,
    generateQuestion,
    answerQuestion,
  } = useYoutube();

  const [localQuery, setLocalQuery] = useState(query);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(localQuery);
    searchVideos(localQuery);
  };

  const onQuick = (q: string) => {
    setLocalQuery(q);
    setQuery(q);
    searchVideos(q);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <YoutubeIcon className="w-6 h-6 text-red-600" />
          YouTube 학습
        </h1>
        <p className="text-sm md:text-base text-gray-500 mt-1">
          YouTube 영어 영상을 검색해 시청하고, AI가 영상 주제로 TOEIC 연습 문제를 만들어드립니다.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-xl focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="예: TOEIC listening, business English..."
              className="flex-1 bg-transparent outline-none text-sm md:text-base"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !localQuery.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            검색
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onQuick(q)}
              className="text-xs md:text-sm px-3 py-1 rounded-full bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {selectedVideo && (
        <div className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
            <iframe
              title={selectedVideo.title}
              src={youtubeEmbedUrl(selectedVideo.id)}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          <div>
            <h2 className="font-bold text-gray-900 text-base md:text-lg">{selectedVideo.title}</h2>
            <p className="text-xs md:text-sm text-gray-500 mt-1">{selectedVideo.channelTitle}</p>
            {selectedVideo.description && (
              <p className="text-xs md:text-sm text-gray-600 mt-2 whitespace-pre-wrap line-clamp-4">
                {selectedVideo.description}
              </p>
            )}
            <a
              href={youtubeWatchUrl(selectedVideo.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs md:text-sm text-blue-600 hover:underline"
            >
              YouTube에서 열기 <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="pt-2 border-t border-gray-100">
            <button
              onClick={generateQuestion}
              disabled={questionLoading}
              className="w-full sm:w-auto px-4 py-2 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 disabled:opacity-50 flex items-center justify-center gap-2 text-sm md:text-base"
            >
              {questionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              이 영상으로 연습 문제 만들기
            </button>
          </div>

          {questionLoading && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              AI가 영상 주제로 문제를 만들고 있습니다...
            </div>
          )}

          {question && (
            <div className="mt-2 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-base md:text-lg font-medium text-gray-900 leading-relaxed">
                {question.question}
              </div>
              <div className="space-y-2">
                {question.options.map((opt, i) => {
                  const isSelected = selectedAnswer === i;
                  const isCorrect = question.answer === i;
                  const showStatus = showExplanation;

                  return (
                    <button
                      key={i}
                      onClick={() => answerQuestion(i)}
                      disabled={selectedAnswer !== null}
                      className={cn(
                        'w-full text-left p-3 md:p-4 rounded-xl border-2 transition-all flex items-center justify-between text-sm md:text-base',
                        !showStatus && 'border-gray-100 hover:border-blue-200 hover:bg-blue-50',
                        showStatus && isCorrect && 'border-green-500 bg-green-50',
                        showStatus && isSelected && !isCorrect && 'border-red-500 bg-red-50',
                        showStatus && !isSelected && !isCorrect && 'border-gray-100 opacity-50'
                      )}
                    >
                      <span className="flex-1 pr-2">
                        <span className="font-bold mr-2 md:mr-3 text-gray-400">
                          {(i + 10).toString(36).toUpperCase()}.
                        </span>
                        {opt}
                      </span>
                      {showStatus && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                      )}
                      {showStatus && isSelected && !isCorrect && (
                        <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              {showExplanation && (
                <div className="p-4 md:p-6 bg-blue-50 rounded-xl border border-blue-100 space-y-3">
                  <div>
                    <h4 className="font-bold text-blue-900 mb-1 text-sm md:text-base">해설</h4>
                    <p className="text-blue-800 text-sm md:text-base">{question.explanation}</p>
                  </div>
                  {question.script && (
                    <div>
                      <h4 className="font-bold text-blue-900 mb-1 text-sm md:text-base">스크립트</h4>
                      <p className="text-blue-800 whitespace-pre-wrap text-sm md:text-base">
                        {question.script}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {loading && videos.length === 0 && (
        <div className="bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
          <p className="text-sm md:text-base">영상을 검색하고 있습니다...</p>
        </div>
      )}

      {videos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((video) => {
            const isActive = selectedVideo?.id === video.id;
            return (
              <button
                key={video.id}
                onClick={() => selectVideo(video)}
                className={cn(
                  'text-left bg-white rounded-2xl border overflow-hidden shadow-sm hover:shadow-md transition-all',
                  isActive ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-100'
                )}
              >
                <div className="aspect-video w-full bg-gray-100 overflow-hidden">
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <YoutubeIcon className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-3 md:p-4">
                  <h3 className="font-bold text-sm md:text-base text-gray-900 line-clamp-2">
                    {video.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">{video.channelTitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!loading && !selectedVideo && videos.length === 0 && !error && (
        <div className="bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-100 text-center text-gray-500 text-sm md:text-base">
          키워드를 입력해 학습에 활용할 YouTube 영상을 검색하세요.
        </div>
      )}
    </div>
  );
}
