import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, Wand2, Save, ArrowRight, CheckCircle, FileText } from 'lucide-react';

interface QuestionOption {
  value: string;
  label: string;
}

interface Question {
  id: string;
  title: string;
  options: QuestionOption[];
}

const QUESTIONS: Question[] = [
  {
    id: 'genre',
    title: '问题 1/5：你想要创作什么题材的小说？',
    options: [
      { value: '悬疑推理', label: '悬疑推理（侦探、破案、解谜）' },
      { value: '现代言情', label: '现代言情（都市、职场、恋爱）' },
      { value: '古代言情', label: '古代言情（宫廷、江湖、穿越）' },
      { value: '奇幻玄幻', label: '奇幻玄幻（魔法、异世界、修真）' },
      { value: '科幻未来', label: '科幻未来（科技、太空、末世）' },
      { value: '武侠仙侠', label: '武侠仙侠（江湖、门派、飞升）' },
      { value: '历史架空', label: '历史架空（朝堂、战争、权谋）' },
      { value: '都市现实', label: '都市现实（生活、成长、社会）' },
    ]
  },
  {
    id: 'protagonistType',
    title: '问题 2/5：主角是什么设定？',
    options: [
      { value: '男性主角', label: '男性主角（独角戏）' },
      { value: '女性主角', label: '女性主角（独角戏）' },
      { value: '双主角', label: '双主角（男女双线）' },
      { value: '群像戏', label: '群像戏（多线叙事）' },
    ]
  },
  {
    id: 'protagonistPersonality',
    title: '问题 3/5：主角的核心性格是？',
    options: [
      { value: '热血正义', label: '热血正义（积极、勇敢、有担当）' },
      { value: '冷静智慧', label: '冷静智慧（理性、谋略、高智商）' },
      { value: '温暖治愈', label: '温暖治愈（善良、温柔、有同理心）' },
      { value: '高冷孤傲', label: '高冷孤傲（冷漠、独立、强大）' },
      { value: '阴暗腹黑', label: '阴暗腹黑（心机、算计、复仇）' },
      { value: '成长逆袭', label: '成长逆袭（从弱到强、打脸升级）' },
    ]
  },
  {
    id: 'coreConflict',
    title: '问题 4/5：小说的核心冲突是什么？',
    options: [
      { value: '生死存亡', label: '生死存亡' },
      { value: '查明真相', label: '查明真相' },
      { value: '爱情阻碍', label: '爱情阻碍' },
      { value: '复仇雪恨', label: '复仇雪恨' },
      { value: '权力争夺', label: '权力争夺' },
      { value: '成长突破', label: '成长突破' },
      { value: '守护保护', label: '守护保护' },
    ]
  },
  {
    id: 'chapterCount',
    title: '问题 5/5：你计划创作多少章？',
    options: [
      { value: '10章', label: '10章（3-5万字）' },
      { value: '15章', label: '15章（4.5-7.5万字）' },
      { value: '20章', label: '20章（6-10万字）' },
      { value: '30章', label: '30章（9-15万字）' },
      { value: '50章', label: '50章（15-25万字）' },
      { value: 'custom', label: '自定义' },
    ]
  }
];

export const Dashboard: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [customChapter, setCustomChapter] = useState('');
  const [loading, setLoading] = useState(false);
  const [outline, setOutline] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (value: string) => {
    setAnswers(prev => ({ ...prev, [QUESTIONS[currentStep].id]: value }));
  };

  const handleNext = () => {
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      generateOutline();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const generateOutline = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const payload = { ...answers };
      if (payload.chapterCount === 'custom') {
        payload.chapterCount = customChapter || '自定义章节';
      }

      const response = await fetch('/api/novels/outline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || '生成大纲失败，请重试');
      }

      const data = await response.json();
      setOutline(data.outline);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmOutline = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const payload = { ...answers };
      if (payload.chapterCount === 'custom') {
        payload.chapterCount = customChapter || '自定义章节';
      }

      const response = await fetch('/api/novels/create-from-outline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          outline,
          params: payload
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to create novel');
      }

      const data = await response.json();
      
      // Navigate to Novel Editor page after success
      window.location.href = `/novel/${data.novelId}`;
    } catch (err: any) {
      console.error(err);
      setError(err.message || '创建失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  if (outline) {
    return (
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <FileText className="h-6 w-6 text-blue-600" />
          大纲确认
        </h2>
        
        <div className="prose prose-blue max-w-none mb-8 bg-gray-50 p-6 rounded-lg max-h-[60vh] overflow-y-auto">
          <pre className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-gray-800">
            {outline}
          </pre>
        </div>

        <div className="flex justify-end gap-4">
          <button
            onClick={() => setOutline(null)}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            返回修改
          </button>
          <button
            onClick={confirmOutline}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin h-5 w-5" /> : <CheckCircle className="h-5 w-5" />}
            确认并创建
          </button>
        </div>
      </div>
    );
  }

  const question = QUESTIONS[currentStep];
  const currentAnswer = answers[question.id];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 transition-all">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-500 mb-2">
            <span>创作向导</span>
            <span>{currentStep + 1} / {QUESTIONS.length}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentStep + 1) / QUESTIONS.length) * 100}%` }}
            ></div>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {question.title}
        </h2>

        <div className="space-y-3">
          {question.options.map((option) => (
            <button
              key={option.value}
              onClick={() => handleSelect(option.value)}
              className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                currentAnswer === option.value
                  ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                  : 'border-gray-200 hover:border-blue-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center">
                <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${
                  currentAnswer === option.value ? 'border-blue-500' : 'border-gray-300'
                }`}>
                  {currentAnswer === option.value && (
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  )}
                </div>
                <span className="font-medium">{option.label}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Custom Input for Chapter Count */}
        {question.id === 'chapterCount' && currentAnswer === 'custom' && (
          <div className="mt-4">
            <input
              type="text"
              value={customChapter}
              onChange={(e) => setCustomChapter(e.target.value)}
              placeholder="请输入具体章节数（例如：80章）"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}

        {error && (
          <div className="mt-6 p-4 bg-red-50 text-red-600 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="mt-8 flex justify-between">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className={`px-6 py-2 rounded-lg font-medium ${
              currentStep === 0
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            上一步
          </button>
          
          <button
            onClick={handleNext}
            disabled={!currentAnswer || loading}
            className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin h-5 w-5" />
                生成中...
              </>
            ) : (
              <>
                {currentStep === QUESTIONS.length - 1 ? '生成大纲' : '下一步'}
                {currentStep !== QUESTIONS.length - 1 && <ArrowRight className="h-5 w-5" />}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
