export interface GoogleTask {
  kind: 'tasks#task';
  id: string;
  etag: string;
  title: string;
  updated: string;
  selfLink: string;
  parent?: string;
  position: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  deleted?: boolean;
  hidden?: boolean;
  links?: Array<{ type: string; description: string; link: string }>;
  webViewLink?: string;
  assignmentInfo?: {
    linkToTask: string;
    surfaceType: 'CONTEXT_TYPE_UNSPECIFIED' | 'GMAIL' | 'DOCUMENT' | 'SPACE';
    driveResourceInfo?: { driveFileId: string; resourceKey?: string };
    spaceInfo?: { space: string };
  };
}

export interface Task extends GoogleTask {
  listId: string;
}

export interface GoogleTaskList {
  kind: 'tasks#taskList';
  id: string;
  etag: string;
  title: string;
  updated: string;
  selfLink: string;
}
