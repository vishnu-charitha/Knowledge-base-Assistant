export interface DashboardStats {
  totalDocuments: number;
  totalQuestions: number;
}

export interface RecentDocument {
  id: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
}

export interface RecentConversation {
  id: string;
  documentName: string;
  question: string;
  response: string;
  createdAt: string;
}

export interface DashboardData {
  stats: DashboardStats;
  recentDocuments: RecentDocument[];
  recentConversations: RecentConversation[];
}
