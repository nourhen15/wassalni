import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

// --- INTERFACES ENRICHIES (Correspondent aux DTOs Backend) ---

export interface Post {
  id?: string;
  userId?: string;
  username?: string;    
  email?: string;       
  title: string;
  content: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  deleted?: boolean;
  likesCount?: number;
  viewsCount?: number;
  commentsCount?: number; 
  currentUserReaction?: string;                    // Nouveau (optimistic UX)
  reactionCounts?: { [key: string]: number };      // Nouveau (Facebook style)
  imageUrl?: string;                               // Nouveau (image optionnelle)
  sentiment?: string;                              // 🤖 Analyse de sentiment
  bookmarkCount?: number;                          // 📌 Nombre de bookmarks
  bookmarked?: boolean;                            // 📌 Bookmarked par l'utilisateur courant
}

export interface Comment {
  id?: string;
  postId?: string;
  userId?: string;
  username?: string;    // Nouveau
  content: string;
  createdAt?: string;
  updatedAt?: string;
  likesCount?: number;
  parentId?: string;
  replies?: Comment[];  // Flux récursif de réponses
}

export interface Report {
  id?: string;
  reporterId?: string;
  postId?: string;
  commentId?: string;
  reason: string;
  description?: string;
  status?: string;      // 'PENDING' | 'REVIEWED'
  createdAt?: string;
}

// --- INTERFACES STATISTIQUES ---

export interface DailyCount {
  date: string;
  count: number;
}

export interface TopPost {
  id: string;
  title: string;
  username: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  status: string;
}

export interface TopContributor {
  userId: string;
  username: string;
  postCount: number;
  commentCount: number;
}

export interface ForumStats {
  totalPosts: number;
  totalComments: number;
  totalReactions: number;
  totalViews: number;
  totalReports: number;

  postsPerStatus: { [key: string]: number };
  reactionsPerType: { [key: string]: number };

  postsPerDay: DailyCount[];
  commentsPerDay: DailyCount[];

  topPosts: TopPost[];
  topContributors: TopContributor[];

  reportsPerStatus: { [key: string]: number };
  reportsPerReason: { [key: string]: number };

  avgReactionsPerPost: number;
  avgCommentsPerPost: number;
  avgViewsPerPost: number;
}

@Injectable({
  providedIn: 'root'
})
export class ForumService {

  // --- URLs DE L'API via Environment ---
  private apiUrl = `${environment.apiBaseUrl}/api/forum/posts`;
  private commentsApiUrl = `${environment.apiBaseUrl}/api/forum/comments`;

  constructor(private http: HttpClient) { }

  // ════════════════════════════════════════════
  //   POSTS (DISCUSSIONS)
  // ════════════════════════════════════════════

  // GET ALL PUBLIC
  getPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(this.apiUrl);
  }

  // GET BY ID PUBLIC
  getPostById(id: string): Observable<Post> {
    return this.http.get<Post>(`${this.apiUrl}/${id}`);
  }

  // GET ALL ADMIN (All posts: Pending, Published, Archived)
  getAdminPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/admin/all`);
  }

  // CREATE (Authentifié)
  createPost(post: Post): Observable<Post> {
    // Plus besoin de passer X-User-Id à la main, l'AuthInterceptor gère le Bearer token !
    return this.http.post<Post>(this.apiUrl, post);
  }

  // UPLOAD IMAGE pour un post
  uploadImage(file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>(`${this.apiUrl.replace('/posts', '/uploads')}/image`, formData);
  }

  // UPDATE (Authentifié : Owner/Admin)
  updatePost(id: string, post: Post): Observable<Post> {
    return this.http.put<Post>(`${this.apiUrl}/${id}`, post);
  }

  // PATCH STATUS (Admin)
  updatePostStatus(id: string, newStatus: string): Observable<any> {
    const body = { status: newStatus };
    return this.http.patch<any>(`${this.apiUrl}/${id}/status`, body);
  }

  // DELETE (Authentifié : Owner/Admin)
  deletePost(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // REACT
  reactToPost(id: string, type: string): Observable<Post> {
    return this.http.post<Post>(`${this.apiUrl}/${id}/react`, { type });
  }

  // ════════════════════════════════════════════
  //   COMMENTAIRES
  // ════════════════════════════════════════════

  // GET COMMENTS (Public)
  getCommentsByPost(postId: string): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.commentsApiUrl}/post/${postId}`);
  }

  // CREATE COMMENT (Authentifié)
  createComment(postId: string, content: string, parentId?: string): Observable<Comment> {
    let url = `${this.commentsApiUrl}?postId=${postId}`;
    if (parentId) {
      url += `&parentId=${parentId}`;
    }
    return this.http.post<Comment>(url, { content });
  }

  // UPDATE COMMENT (Authentifié : Owner/Admin)
  updateComment(commentId: string, content: string): Observable<Comment> {
    return this.http.put<Comment>(`${this.commentsApiUrl}/${commentId}`, { content });
  }

  // DELETE COMMENT (Authentifié : Owner/Admin)
  deleteComment(commentId: string): Observable<void> {
    return this.http.delete<void>(`${this.commentsApiUrl}/${commentId}`);
  }

  // REACT COMMENT
  reactToComment(commentId: string, type: string): Observable<Comment> {
    return this.http.post<Comment>(`${this.commentsApiUrl}/${commentId}/react`, { type });
  }

  // ════════════════════════════════════════════
  //   SIGNALEMENTS (REPORTS)
  // ════════════════════════════════════════════

  private reportsApiUrl = `${environment.apiBaseUrl}/api/forum/reports`;

  // Signaler un post ou un commentaire (Utilisateur authentifié)
  createReport(report: Partial<Report>): Observable<Report> {
    return this.http.post<Report>(this.reportsApiUrl, report);
  }

  // Récupérer tous les signalements (Admin)
  getAllReports(): Observable<Report[]> {
    return this.http.get<Report[]>(this.reportsApiUrl);
  }

  // Récupérer les signalements en attente (Admin)
  getPendingReports(): Observable<Report[]> {
    return this.http.get<Report[]>(`${this.reportsApiUrl}/pending`);
  }

  // Marquer un signalement comme traité (Admin)
  markReportReviewed(id: string): Observable<Report> {
    return this.http.put<Report>(`${this.reportsApiUrl}/${id}/review`, {});
  }

  // ════════════════════════════════════════════
  //   STATISTIQUES (ADMIN)
  // ════════════════════════════════════════════

  private statsApiUrl = `${environment.apiBaseUrl}/api/forum/stats`;

  getForumStats(): Observable<ForumStats> {
    return this.http.get<ForumStats>(this.statsApiUrl);
  }

  // ════════════════════════════════════════════
  //   BOOKMARKS (📌 Favoris)
  // ════════════════════════════════════════════

  private bookmarksApiUrl = `${environment.apiBaseUrl}/api/forum/bookmarks`;

  toggleBookmark(postId: string): Observable<{ bookmarked: boolean; bookmarkCount: number }> {
    return this.http.post<{ bookmarked: boolean; bookmarkCount: number }>(`${this.bookmarksApiUrl}/${postId}`, {});
  }

  getMyBookmarks(): Observable<Post[]> {
    return this.http.get<Post[]>(this.bookmarksApiUrl);
  }

  // ════════════════════════════════════════════
  //   TOP CONTRIBUTEURS (🏆)
  // ════════════════════════════════════════════

  getTopContributors(): Observable<{ userId: string; username: string; postCount: number; rank: number }[]> {
    return this.http.get<{ userId: string; username: string; postCount: number; rank: number }[]>(`${this.apiUrl}/top-contributors`);
  }
}
