import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2, ArrowLeft, BookOpen, PenTool, Hash, Download } from 'lucide-react';
import { parseNovelContent } from '../lib/chapterParser';

interface Novel {
  id: string;
  genre: string;
  content: string;
  style: string;
  word_count: number;
  created_at: string;
}

interface Section {
  title: string;
  content: string;
  isOutline: boolean;
}

export const NovelEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [novel, setNovel] = useState<Novel | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [nextChapterNum, setNextChapterNum] = useState(1);
  const contentEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNovel();
  }, [id]);

  useEffect(() => {
    if (novel) {
      const { sections, maxChapterNum } = parseNovelContent(novel.content);
      setSections(sections);
      setNextChapterNum(maxChapterNum + 1);
    }
  }, [novel]);

  const isCompleted = () => {
    if (!novel) return false;
    const styleConfig = JSON.parse(novel.style || '{}');
    let maxChapters = 50;
    if (styleConfig.chapterCount) {
        const match = styleConfig.chapterCount.match(/(\d+)/);
        if (match) maxChapters = parseInt(match[1]);
    }
    return nextChapterNum > maxChapters;
  };

  const fetchNovel = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(`/api/novels/${id}`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setNovel(data);
      }
    } catch (error) {
      console.error('Error fetching novel:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateChapter = async () => {
    if (!novel) return;

    // Check if we reached the chapter limit
    const styleConfig = JSON.parse(novel.style || '{}');
    let maxChapters = 50; // default
    if (styleConfig.chapterCount) {
        // chapterCount could be "10章" or "custom" (if custom, we might need another field or parse it)
        // Based on Dashboard.tsx, custom value is stored in chapterCount directly if custom is selected.
        // Format is usually "10章" or "80章" or just number string.
        const match = styleConfig.chapterCount.match(/(\d+)/);
        if (match) {
            maxChapters = parseInt(match[1]);
        }
    }

    if (nextChapterNum > maxChapters) {
        alert('小说已完结！达到计划章节数。');
        return;
    }

    setGenerating(true);

    const chapterTitle = `第 ${nextChapterNum} 章`;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(`/api/novels/${id}/generate-chapter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          chapterTitle,
          context: novel.content // Pass current content as context
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate chapter');
      }

      const data = await response.json();
      
      // Update local state
      setNovel(prev => prev ? ({
        ...prev,
        content: data.fullContent,
        word_count: (prev.word_count || 0) + (data.content.length)
      }) : null);

      // Scroll to bottom
      setTimeout(() => {
        contentEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

    } catch (error) {
      console.error('Error generating chapter:', error);
      alert('生成章节失败，请重试');
    } finally {
      setGenerating(false);
    }
  };

  const exportContent = (title: string, content: string) => {
    const element = document.createElement("a");
    const file = new Blob([content], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${title}.txt`;
    document.body.appendChild(element); // Required for this to work in FireFox
    element.click();
    document.body.removeChild(element);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!novel) {
    return <div className="p-8 text-center">小说未找到</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 h-[calc(100vh-80px)] flex gap-6">
      {/* Left Sidebar: TOC */}
      <div className="w-64 flex-shrink-0 hidden lg:flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden h-full">
        <div className="p-4 border-b border-gray-100 bg-gray-50 font-bold text-gray-700 flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            目录
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sections.map((section, index) => (
                <button
                    key={index}
                    onClick={() => {
                        const el = document.getElementById(`section-${index}`);
                        el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate transition-colors ${
                        section.isOutline 
                        ? 'text-gray-500 hover:bg-gray-100' 
                        : 'text-blue-700 hover:bg-blue-50 font-medium'
                    }`}
                    title={section.title}
                >
                    {section.title}
                </button>
            ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/history')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-600" />
                {JSON.parse(novel.style || '{}').genre || '小说创作'}
              </h1>
              <p className="text-sm text-gray-500">
              总字数: {novel.word_count} · {new Date(novel.created_at).toLocaleDateString()}
              {isCompleted() && <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">已完结</span>}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
            {isCompleted() ? (
                <div className="px-4 py-2 bg-green-50 text-green-700 rounded-lg border border-green-200 font-medium flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    全书完
                </div>
            ) : (
                <>
                <button
                    onClick={() => exportContent(`${JSON.parse(novel.style || '{}').genre || '小说'}-全文`, novel.content)}
                    className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors text-sm font-medium mr-2"
                    title="导出全文"
                >
                    <Download className="h-4 w-4" />
                    导出全文
                </button>
                <div className="h-6 w-px bg-gray-200 mx-1"></div>
                <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                    <span className="text-sm text-gray-500 font-medium">生成</span>
                    <span className="text-sm font-bold text-gray-900">第</span>
                    <input 
                        type="number" 
                        min={1}
                        value={nextChapterNum}
                        onChange={(e) => setNextChapterNum(parseInt(e.target.value) || 1)}
                        className="bg-transparent border-b border-gray-300 focus:border-blue-500 focus:ring-0 text-center w-12 font-bold text-blue-600"
                    />
                    <span className="text-sm font-bold text-gray-900">章</span>
                </div>
                <button
                    onClick={handleGenerateChapter}
                    disabled={generating}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm"
                >
                    {generating ? <Loader2 className="animate-spin h-4 w-4" /> : <PenTool className="h-4 w-4" />}
                    {generating ? '正在创作...' : '开始生成'}
                </button>
                </>
            )}
        </div>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto pr-2 space-y-6 pb-20">
          {sections.map((section, index) => (
            <div 
              key={index} 
              id={`section-${index}`}
              className={`bg-white rounded-xl shadow-sm border ${section.isOutline ? 'border-gray-100 bg-gray-50' : 'border-blue-100'} overflow-hidden transition-all hover:shadow-md group`}
            >
              <div className={`px-6 py-3 border-b ${section.isOutline ? 'bg-gray-100 border-gray-200' : 'bg-blue-50 border-blue-100'} flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  {section.isOutline ? (
                    <Hash className="h-4 w-4 text-gray-500" />
                  ) : (
                    <BookOpen className="h-4 w-4 text-blue-600" />
                  )}
                  <h3 className={`font-bold ${section.isOutline ? 'text-gray-700' : 'text-blue-800'}`}>
                    {section.title}
                  </h3>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    exportContent(section.title, section.content);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/50 rounded text-gray-500 hover:text-blue-600"
                  title="导出本章"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
              <div className="p-8 prose prose-blue max-w-none">
                  <div className="font-serif text-lg leading-relaxed text-gray-800 whitespace-pre-wrap">
                      {section.content}
                  </div>
              </div>
            </div>
          ))}
          <div ref={contentEndRef} />
        </div>
      </div>
    </div>
  );
};
