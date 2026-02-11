import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Clock, Book, Loader2, Edit } from 'lucide-react';
import { parseNovelContent } from '../lib/chapterParser';

interface Novel {
  id: string;
  genre: string;
  word_count: number;
  content: string;
  created_at: string;
  style?: string; // Add style to interface
}

export const History: React.FC = () => {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch('/api/novels/history', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch history');

      const data = await response.json();
      setNovels(data.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isCompleted = (novel: Novel) => {
    const styleConfig = JSON.parse(novel.style || '{}');
    let maxChapters = 50;
    if (styleConfig.chapterCount) {
        const match = styleConfig.chapterCount.match(/(\d+)/);
        if (match) maxChapters = parseInt(match[1]);
    }
    const { maxChapterNum } = parseNovelContent(novel.content);
    return maxChapterNum >= maxChapters;
  };

  const getChaptersList = (content: string) => {
      const { sections } = parseNovelContent(content);
      // Filter out outline (isOutline: true) if you want only chapters
      // Or keep them but mark them. Usually History hover shows all.
      // But we should filter outline to just show chapters typically.
      return sections.filter(s => !s.isOutline).map(s => s.title);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getGenreName = (genre: string) => {
    // Return genre directly if it's already Chinese (new format)
    // Or map old english genres if any exist
    const map: Record<string, string> = {
      romance: '都市言情',
      scifi: '科幻未来',
      mystery: '悬疑推理',
      wuxia: '武侠江湖',
      historical: '历史架空',
      campus: '青春校园',
    };
    return map[genre] || genre;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin h-8 w-8 text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">创作历史</h2>
      </div>

      {error && (
        <div className="bg-red-50 text-red-500 p-4 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {novels.map((novel) => (
          <div
            key={novel.id}
            onClick={() => navigate(`/novel/${novel.id}`)}
            className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow cursor-pointer group"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {getGenreName(novel.genre)}
                </span>
                <span className="flex items-center text-xs text-gray-500">
                  <Clock className="h-3 w-3 mr-1" />
                  {formatDate(novel.created_at)}
                </span>
              </div>
              
              <div className="mb-4 h-32 overflow-hidden relative group-hover:hidden">
                <p className="text-gray-600 text-sm leading-relaxed line-clamp-5">
                  {novel.content}
                </p>
                <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white to-transparent" />
              </div>
              
              {/* Directory Overlay on Hover */}
              <div className="hidden group-hover:block mb-4 h-32 overflow-y-auto bg-gray-50 rounded p-2 text-xs text-gray-600">
                  <div className="font-bold mb-2 text-gray-900">目录 ({getChaptersList(novel.content).length}章)</div>
                  <ul className="space-y-1">
                      {getChaptersList(novel.content).slice(0, 10).map((title, idx) => (
                          <li key={idx} className="truncate">• {title}</li>
                      ))}
                      {getChaptersList(novel.content).length > 10 && <li className="text-gray-400">...</li>}
                  </ul>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex items-center text-xs text-gray-500">
                  <Book className="h-3 w-3 mr-1" />
                  {novel.word_count} 字
                  {isCompleted(novel) && <span className="ml-2 text-green-600 font-bold">已完结</span>}
                </div>
                <div className="flex items-center text-sm font-medium text-blue-600 group-hover:text-blue-700">
                  <Edit className="h-4 w-4 mr-1" />
                  {isCompleted(novel) ? '阅读全文' : '继续创作'}
                </div>
              </div>
            </div>
          </div>
        ))}

        {novels.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-500">
            暂无创作记录，快去创作吧！
          </div>
        )}
      </div>
    </div>
  );
};
