
export type Priority = 'low' | 'medium' | 'high';

export interface Todo {
  id: string;
  title: string;
  description: string;
  is_completed: boolean;
  priority: Priority;
  created_at: string;
  due_date?: string;
}

export interface SmartAnalysis {
  suggestedPriority: Priority;
  reasoning: string;
  tags: string[];
}
