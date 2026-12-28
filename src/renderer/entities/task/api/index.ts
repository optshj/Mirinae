import { http } from '@/shared/lib/http';
import { GoogleTask, GoogleTaskList } from '@/shared/types/TaskType';
import { GoogleTaskBody } from '../types';

const TASKS_API_URL = 'https://tasks.googleapis.com/tasks/v1';
const MAX_PAGES = 20;

export const taskListApi = {
  list: async () => {
    const response = await http.get<{ items?: GoogleTaskList[] }>(`${TASKS_API_URL}/users/@me/lists`, { params: { maxResults: 100 } });
    return response.items ?? [];
  },
  insert: (title: string) => {
    return http.post<GoogleTaskList>(`${TASKS_API_URL}/users/@me/lists`, { title });
  },
  patch: (listId: string, title: string) => {
    return http.patch<GoogleTaskList>(`${TASKS_API_URL}/users/@me/lists/${listId}`, { title });
  },
  delete: (listId: string) => {
    return http.delete(`${TASKS_API_URL}/users/@me/lists/${listId}`);
  }
};

export const taskApi = {
  list: async (listId: string) => {
    const googleTasks: GoogleTask[] = [];
    let pageToken: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const response = await http.get<{ items?: GoogleTask[]; nextPageToken?: string }>(`${TASKS_API_URL}/lists/${listId}/tasks`, {
        params: {
          maxResults: 100,
          showCompleted: 'true',
          showHidden: 'true',
          ...(pageToken && { pageToken })
        }
      });
      googleTasks.push(...(response.items ?? []));
      pageToken = response.nextPageToken;
      if (!pageToken) break;
    }
    return googleTasks;
  },
  insert: (listId: string, body: GoogleTaskBody, parent?: string) => {
    return http.post<GoogleTask>(`${TASKS_API_URL}/lists/${listId}/tasks`, body, { params: { ...(parent && { parent }) } });
  },
  patch: (listId: string, taskId: string, body: GoogleTaskBody) => {
    return http.patch<GoogleTask>(`${TASKS_API_URL}/lists/${listId}/tasks/${taskId}`, body);
  },
  delete: (listId: string, taskId: string) => {
    return http.delete(`${TASKS_API_URL}/lists/${listId}/tasks/${taskId}`);
  },
  move: (listId: string, taskId: string, params: { previous?: string; destinationTasklist?: string }) => {
    return http.post<GoogleTask>(`${TASKS_API_URL}/lists/${listId}/tasks/${taskId}/move`, undefined, { params });
  }
};
