
export type KnowledgeArticleStatus = 'Draft' | 'Approved' | 'Rejected';

export interface KnowledgeArticle {
  id: number;
  ticketId: number;
  ticketNumber: string;
  title: string;
  problem: string;
  rootCause: string;
  solution: string;
  steps: string[];
  category: string;
  status: KnowledgeArticleStatus;
  createdById: number;
  createdAt: string;
  updatedAt: string | null;
  reviewedById: number | null;
  reviewedAt: string | null;
  reviewComments: string | null;
}

export interface UpdateKnowledgeArticleRequest {
  title: string;
  problem: string;
  rootCause: string;
  solution: string;
  steps: string[];
  category: string;
}

export interface ReviewKnowledgeArticleRequest {
  status: 'Approved' | 'Rejected';
  reviewComments: string;
}
