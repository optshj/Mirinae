export interface TaskInput {
  title: string;
  notes?: string;
  status?: 'needsAction' | 'completed';
  due?: string;
  parent?: string;
}

export interface GoogleTaskBody {
  title?: string;
  notes?: string;
  status?: 'needsAction' | 'completed';
  due?: string | null;
  completed?: null;
}
