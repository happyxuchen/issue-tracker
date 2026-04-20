export type Issue = {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  user_id?: number | null;
  assignee_id?: number | null;
  assignee_name?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type IssueComment = {
  id: number;
  issue_id: number;
  user_id: number;
  content: string;
  created_at: string;
  author_name?: string | null;
};

export type IssueActivity = {
  id: number;
  issue_id: number;
  user_id: number;
  action: string;
  details?: string | null;
  created_at: string;
  actor_name?: string | null;
};

export type IssuePageMeta = {
  page: number;
  per_page: number;
  total: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
};

export type UserOption = {
  id: number;
  username: string;
};
