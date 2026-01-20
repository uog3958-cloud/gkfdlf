
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabaseClient';
import { analyzeTask } from './geminiService';
import { Todo, Priority } from './types';
import { 
  PlusIcon, 
  TrashIcon, 
  CheckCircleIcon, 
  SparklesIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid } from '@heroicons/react/24/solid';

const App: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'completed'>('all');

  const fetchTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('todos')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) {
        console.error('Supabase fetch error:', fetchError);
        setError(`데이터를 불러오지 못했습니다: ${fetchError.message}`);
      } else {
        setTodos(data || []);
      }
    } catch (err: any) {
      setError('서버 연결에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    let priority: Priority = 'medium';
    setIsAnalyzing(true);
    
    try {
      // Gemini AI를 이용한 할 일 분석 (중요도 자동 결정)
      const analysis = await analyzeTask(newTitle, newDesc);
      if (analysis && analysis.suggestedPriority) {
        priority = analysis.suggestedPriority.toLowerCase() as Priority;
      }
      
      const { data, error: insertError } = await supabase
        .from('todos')
        .insert([{ 
          title: newTitle, 
          description: newDesc, 
          priority,
          is_completed: false 
        }])
        .select();

      if (insertError) {
        alert(`저장 실패: ${insertError.message}`);
      } else if (data) {
        setTodos([data[0], ...todos]);
        setNewTitle('');
        setNewDesc('');
      }
    } catch (err) {
      console.error('Add todo failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleTodo = async (todo: Todo) => {
    const { error: updateError } = await supabase
      .from('todos')
      .update({ is_completed: !todo.is_completed })
      .eq('id', todo.id);

    if (updateError) {
      alert('상태 변경 실패');
    } else {
      setTodos(todos.map(t => t.id === todo.id ? { ...t, is_completed: !t.is_completed } : t));
    }
  };

  const deleteTodo = async (id: string) => {
    if (!confirm('이 할 일을 삭제할까요?')) return;
    const { error: deleteError } = await supabase
      .from('todos')
      .delete()
      .eq('id', id);

    if (deleteError) {
      alert('삭제 실패');
    } else {
      setTodos(todos.filter(t => t.id !== id));
    }
  };

  const filteredTodos = todos.filter(t => {
    if (activeFilter === 'active') return !t.is_completed;
    if (activeFilter === 'completed') return t.is_completed;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-2xl mx-auto">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-black tracking-tight text-slate-900 flex items-center justify-center gap-3">
            <span className="text-indigo-600 italic">Gemini</span> 할일 관리
          </h1>
          <p className="mt-3 text-slate-500 font-medium">AI가 분석하는 똑똑한 할 일 관리 서비스</p>
        </header>

        {/* 입력 섹션 */}
        <section className="bg-white rounded-3xl shadow-2xl p-6 mb-8 border border-slate-100 ring-1 ring-slate-900/5 transition-all hover:shadow-indigo-100">
          <form onSubmit={handleAddTodo} className="space-y-4">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="무엇을 해야 하나요?"
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-lg font-bold placeholder:text-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              required
            />
            <textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="상세 내용을 적어주세요 (AI가 중요도를 분석합니다)"
              className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all min-h-[100px] resize-none"
            />
            <button
              type="submit"
              disabled={isAnalyzing}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-white font-bold text-lg transition-all active:scale-95 shadow-lg shadow-indigo-200 ${
                isAnalyzing 
                ? 'bg-slate-400 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <SparklesIcon className="w-6 h-6 animate-pulse" />
                  AI 분석 중...
                </>
              ) : (
                <>
                  <PlusIcon className="w-6 h-6" />
                  할 일 추가하기
                </>
              )}
            </button>
          </form>
        </section>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3 text-rose-700 text-sm">
              <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0" />
              <p><strong>DB 연결 오류:</strong> {error}</p>
            </div>
            <button onClick={fetchTodos} className="p-2 hover:bg-rose-100 rounded-xl text-rose-700">
              <ArrowPathIcon className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* 필터 탭 */}
        <div className="flex items-center justify-between mb-6 px-2">
          <div className="flex bg-slate-200 p-1.5 rounded-2xl">
            {[
              { id: 'all', label: '전체' },
              { id: 'active', label: '진행 중' },
              { id: 'completed', label: '완료' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id as any)}
                className={`px-5 py-2 text-sm font-bold rounded-xl transition-all ${
                  activeFilter === f.id 
                  ? 'bg-white text-indigo-600 shadow-md' 
                  : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-sm font-bold text-slate-400">
             {filteredTodos.length}개 항목
          </span>
        </div>

        {/* 리스트 섹션 */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex flex-col items-center py-20 gap-4">
              <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium">데이터를 불러오고 있습니다...</p>
            </div>
          ) : filteredTodos.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-100">
              <p className="text-slate-300 text-lg font-medium">등록된 할 일이 없습니다.</p>
            </div>
          ) : (
            filteredTodos.map((todo) => (
              <div
                key={todo.id}
                className={`group flex items-start gap-4 p-5 bg-white rounded-3xl shadow-sm border border-slate-50 hover:shadow-xl hover:shadow-indigo-50/50 hover:border-indigo-100 transition-all ${
                  todo.is_completed ? 'opacity-60 bg-slate-50/50' : ''
                }`}
              >
                <button
                  onClick={() => toggleTodo(todo)}
                  className="mt-1 transition-transform active:scale-90"
                >
                  {todo.is_completed ? (
                    <CheckCircleSolid className="w-8 h-8 text-indigo-500" />
                  ) : (
                    <div className="w-8 h-8 rounded-full border-2 border-slate-200 hover:border-indigo-400 transition-colors" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`text-lg font-bold truncate ${
                      todo.is_completed ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}>
                      {todo.title}
                    </h3>
                    <PriorityBadge priority={todo.priority} />
                  </div>
                  {todo.description && (
                    <p className={`text-sm mb-3 leading-relaxed line-clamp-2 ${
                      todo.is_completed ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      {todo.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-[11px] font-bold text-slate-300 uppercase tracking-tighter">
                    <span className="flex items-center gap-1">
                      <ClockIcon className="w-3.5 h-3.5" />
                      {new Date(todo.created_at).toLocaleDateString('ko-KR')}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const labels = { low: '낮음', medium: '보통', high: '높음' };
  const styles = {
    low: 'bg-emerald-100 text-emerald-700',
    medium: 'bg-amber-100 text-amber-700',
    high: 'bg-rose-100 text-rose-700'
  };

  return (
    <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${styles[priority]}`}>
      {labels[priority]}
    </span>
  );
};

export default App;
