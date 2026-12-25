// src/app/backoffice/claims/models/comment.model.ts

export interface CommentDTO {
  reclamationId: string;
  userId: string;
  message: string;
  parentCommentId?: string;
}

export interface CommentResponse {
  id: string;
  reclamationId: string;
  userId: string;
  message: string;
  parentCommentId?: string;
  createdAt: string;
}