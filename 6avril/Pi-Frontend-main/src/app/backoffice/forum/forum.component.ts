import { Component, OnInit } from '@angular/core';
import { ForumService, Post, Report, ForumStats } from '../../frontoffice/forum/services/forum.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-forum-admin',
  templateUrl: './forum.component.html',
  styleUrls: ['./forum.component.css']
})
export class ForumComponent implements OnInit {

  // ─── Posts ───
  posts: Post[] = [];
  isLoading = true;
  postFilter: 'ALL' | 'PENDING' | 'PUBLISHED' | 'DRAFT' = 'ALL';

  // ─── Modal de détail / modération ───
  selectedPost: Post | null = null;
  showPostModal = false;
  isUpdatingStatus = false;

  // ─── Reports ───
  reports: Report[] = [];
  isLoadingReports = true;
  activeTab: 'posts' | 'reports' | 'stats' = 'posts';
  reportFilter: 'ALL' | 'PENDING' | 'REVIEWED' = 'ALL';

  // ─── Modal d'examen de signalement ───
  selectedReport: Report | null = null;
  reportedPost: Post | null = null;
  showReportExamModal = false;
  isLoadingReportedPost = false;

  // ─── Statistiques ───
  stats: ForumStats | null = null;
  isLoadingStats = false;
  statsLoaded = false;

  constructor(private forumService: ForumService) { }

  ngOnInit(): void {
    this.loadAllPosts();
    this.loadAllReports();
  }

  // ════ POSTS ════

  loadAllPosts(): void {
    this.isLoading = true;
    this.forumService.getAdminPosts().subscribe({
      next: (data) => { this.posts = data; this.isLoading = false; },
      error: () => { this.isLoading = false; }
    });
  }

  get filteredPosts(): Post[] {
    if (this.postFilter === 'ALL') return this.posts;
    return this.posts.filter(p => p.status === this.postFilter);
  }

  get pendingPostsCount(): number {
    return this.posts.filter(p => p.status === 'PENDING').length;
  }

  // ─── Ouvrir le modal de détail pour décision admin ───
  openPostModal(post: Post): void {
    this.selectedPost = { ...post };
    this.showPostModal = true;
  }

  closePostModal(): void {
    this.showPostModal = false;
    this.selectedPost = null;
  }

  // ─── Actions de modération depuis le modal ───
  approvePost(): void {
    if (!this.selectedPost?.id) return;
    this.isUpdatingStatus = true;
    this.forumService.updatePostStatus(this.selectedPost.id, 'PUBLISHED').subscribe({
      next: (updated) => {
        const idx = this.posts.findIndex(p => p.id === updated.id);
        if (idx !== -1) this.posts[idx].status = 'PUBLISHED';
        this.isUpdatingStatus = false;
        this.closePostModal();
      },
      error: () => { this.isUpdatingStatus = false; alert('Erreur lors de l\'approbation.'); }
    });
  }

  rejectPost(): void {
    if (!this.selectedPost?.id) return;
    this.isUpdatingStatus = true;
    // DRAFT = refusé : le post redevient invisible sans être supprimé
    this.forumService.updatePostStatus(this.selectedPost.id, 'DRAFT').subscribe({
      next: (updated) => {
        const idx = this.posts.findIndex(p => p.id === updated.id);
        if (idx !== -1) this.posts[idx].status = 'DRAFT';
        this.isUpdatingStatus = false;
        this.closePostModal();
      },
      error: () => { this.isUpdatingStatus = false; alert('Erreur lors du refus.'); }
    });
  }

  setPending(): void {
    if (!this.selectedPost?.id) return;
    this.isUpdatingStatus = true;
    this.forumService.updatePostStatus(this.selectedPost.id, 'PENDING').subscribe({
      next: (updated) => {
        const idx = this.posts.findIndex(p => p.id === updated.id);
        if (idx !== -1) this.posts[idx].status = 'PENDING';
        this.isUpdatingStatus = false;
        this.closePostModal();
      },
      error: () => { this.isUpdatingStatus = false; }
    });
  }

  deletePost(id: string | undefined, fromModal = false): void {
    if (!id) return;
    if (confirm('ADMIN : Confirmer la suppression définitive de ce post ?')) {
      this.forumService.deletePost(id).subscribe(() => {
        this.posts = this.posts.filter(p => p.id !== id);
        if (fromModal) this.closePostModal();
      });
    }
  }

  // ─── Helpers ───
  getCountByStatus(status: string): number {
    return this.posts.filter(p => p.status === status).length;
  }

  getStatusClass(status: string | undefined): string {
    switch (status) {
      case 'PUBLISHED': return 'badge-published';
      case 'PENDING':   return 'badge-pending';
      case 'DRAFT':     return 'badge-draft';
      case 'DELETED':   return 'badge-archived';
      default: return 'badge-default';
    }
  }

  formatDate(date: string | undefined): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  // ════ REPORTS ════

  loadAllReports(): void {
    this.isLoadingReports = true;
    this.forumService.getAllReports().subscribe({
      next: (data) => { this.reports = data; this.isLoadingReports = false; },
      error: () => { this.isLoadingReports = false; }
    });
  }

  get filteredReports(): Report[] {
    if (this.reportFilter === 'PENDING') return this.reports.filter(r => r.status === 'PENDING');
    if (this.reportFilter === 'REVIEWED') return this.reports.filter(r => r.status === 'REVIEWED');
    return this.reports;
  }

  get pendingCount(): number {
    return this.reports.filter(r => r.status === 'PENDING').length;
  }

  markReviewed(report: Report): void {
    if (!report.id) return;
    this.forumService.markReportReviewed(report.id).subscribe({
      next: (updated) => {
        const idx = this.reports.findIndex(r => r.id === report.id);
        if (idx !== -1) this.reports[idx].status = updated.status;
      },
      error: () => alert('Erreur lors de la mise à jour du signalement.')
    });
  }

  getReportTargetLabel(report: Report): string {
    if (report.postId) return '📝 Post';
    if (report.commentId) return '💬 Commentaire';
    return '—';
  }

  // ─── Ouvrir le modal d'examen d'un signalement ───
  openReportExam(report: Report): void {
    this.selectedReport = report;
    this.reportedPost = null;
    this.showReportExamModal = true;

    if (report.postId) {
      // Chercher d'abord dans la liste déjà chargée
      const cached = this.posts.find(p => p.id === report.postId);
      if (cached) {
        this.reportedPost = cached;
      } else {
        // Sinon appel API
        this.isLoadingReportedPost = true;
        this.forumService.getPostById(report.postId).subscribe({
          next: (post) => { this.reportedPost = post; this.isLoadingReportedPost = false; },
          error: () => { this.isLoadingReportedPost = false; }
        });
      }
    }
  }

  closeReportExam(): void {
    this.showReportExamModal = false;
    this.selectedReport = null;
    this.reportedPost = null;
  }

  // ─── Marquer le signalement comme traité depuis le modal ───
  markReviewedFromModal(): void {
    if (!this.selectedReport?.id) return;
    this.forumService.markReportReviewed(this.selectedReport.id).subscribe({
      next: (updated) => {
        const idx = this.reports.findIndex(r => r.id === this.selectedReport!.id);
        if (idx !== -1) this.reports[idx].status = updated.status;
        if (this.selectedReport) this.selectedReport.status = updated.status;
      },
      error: () => alert('Erreur lors de la mise à jour du signalement.')
    });
  }

  // ─── Action sur le post signalé depuis le modal d'examen ───
  approveReportedPost(): void {
    if (!this.reportedPost?.id) return;
    this.forumService.updatePostStatus(this.reportedPost.id, 'PUBLISHED').subscribe({
      next: (updated) => {
        if (this.reportedPost) this.reportedPost.status = updated.status;
        const idx = this.posts.findIndex(p => p.id === updated.id);
        if (idx !== -1) this.posts[idx].status = updated.status;
      }
    });
  }

  rejectReportedPost(): void {
    if (!this.reportedPost?.id) return;
    this.forumService.updatePostStatus(this.reportedPost.id, 'DRAFT').subscribe({
      next: (updated) => {
        if (this.reportedPost) this.reportedPost.status = updated.status;
        const idx = this.posts.findIndex(p => p.id === updated.id);
        if (idx !== -1) this.posts[idx].status = updated.status;
      }
    });
  }

  deleteReportedPost(): void {
    if (!this.reportedPost?.id) return;
    if (confirm('Supprimer définitivement ce post signalé ?')) {
      this.forumService.deletePost(this.reportedPost.id).subscribe({
        next: () => {
          this.posts = this.posts.filter(p => p.id !== this.reportedPost!.id);
          // Après suppression, marquer aussi le signalement comme traité
          this.markReviewedFromModal();
          this.closeReportExam();
        }
      });
    }
  }

  // ─── Utility Methods for Emojis and Images ───
  getReactionEmoji(reactionType?: string): string {
    switch(reactionType) {
      case 'LIKE': return '👍';
      case 'LOVE': return '❤️';
      case 'HAHA': return '😂';
      case 'WOW': return '😮';
      case 'SAD': return '😢';
      case 'ANGRY': return '😡';
      default: return '👍';
    }
  }

  getReactionSummary(post: Post): { emoji: string; count: number }[] {
    if (!post || !post.reactionCounts) return [];
    const summary: { emoji: string; count: number }[] = [];
    for (const [type, count] of Object.entries(post.reactionCounts)) {
      if (count > 0) {
        summary.push({ emoji: this.getReactionEmoji(type), count });
      }
    }
    return summary.sort((a, b) => b.count - a.count);
  }

  getPostImageUrl(url?: string): string | null {
    if (!url) return null;
    if (url.startsWith('/')) {
      const base = (window as any)['env']?.apiBaseUrl || 'http://localhost:8082';
      return base + url;
    }
    return url;
  }

  // ════════════════════════════════════════════════════════════════════════
  //  STATISTIQUES
  // ════════════════════════════════════════════════════════════════════════

  onTabChange(tab: 'posts' | 'reports' | 'stats'): void {
    this.activeTab = tab;
    if (tab === 'stats' && !this.statsLoaded) {
      this.loadStats();
    }
  }

  loadStats(): void {
    this.isLoadingStats = true;
    this.forumService.getForumStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.isLoadingStats = false;
        this.statsLoaded = true;
      },
      error: () => {
        this.isLoadingStats = false;
      }
    });
  }

  refreshStats(): void {
    this.statsLoaded = false;
    this.loadStats();
  }

  // ─── Helpers pour les graphiques CSS ───

  /** Retourne le % pour les barres du graphique (rappport au max) */
  getBarPercent(value: number, data: { [key: string]: number } | undefined): number {
    if (!data) return 0;
    const values = Object.values(data);
    const max = Math.max(...values, 1);
    return (value / max) * 100;
  }

  /** Retourne la hauteur de barre pour le graphique d'activité */
  getActivityBarHeight(count: number, data: Array<{date: string, count: number}> | undefined): number {
    if (!data || data.length === 0) return 0;
    const max = Math.max(...data.map(d => d.count), 1);
    return (count / max) * 100;
  }

  /** Format jour de la semaine (Lun, Mar, ...) */
  formatDayLabel(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { weekday: 'short' });
  }

  /** Format date courte (13 avr.) */
  formatDayShort(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  /** Total des réactions dans les stats */
  getTotalFromMap(data: { [key: string]: number } | undefined): number {
    if (!data) return 0;
    return Object.values(data).reduce((sum, val) => sum + val, 0);
  }

  /** Couleur pour le type de réaction */
  getReactionColor(type: string): string {
    const colors: { [key: string]: string } = {
      'LIKE': '#3b82f6',
      'LOVE': '#ef4444',
      'HAHA': '#f59e0b',
      'WOW': '#8b5cf6',
      'SAD': '#6366f1',
      'ANGRY': '#dc2626'
    };
    return colors[type] || '#94a3b8';
  }

  /** Couleur pour le statut */
  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'PUBLISHED': '#22c55e',
      'PENDING': '#f59e0b',
      'DRAFT': '#ef4444'
    };
    return colors[status] || '#94a3b8';
  }

  /** Label français pour le statut */
  getStatusLabel(status: string): string {
    const labels: { [key: string]: string } = {
      'PUBLISHED': 'Publiés',
      'PENDING': 'En attente',
      'DRAFT': 'Refusés'
    };
    return labels[status] || status;
  }

  /** Style conic-gradient pour donut chart des signalements par raison */
  getDonutGradient(): string {
    if (!this.stats?.reportsPerReason) return 'conic-gradient(#e2e8f0 0% 100%)';
    const entries = Object.entries(this.stats.reportsPerReason);
    if (entries.length === 0) return 'conic-gradient(#e2e8f0 0% 100%)';

    const total = entries.reduce((sum, [, val]) => sum + val, 0);
    if (total === 0) return 'conic-gradient(#e2e8f0 0% 100%)';

    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#3b82f6', '#ef4444', '#14b8a6'];
    let accumulated = 0;
    const segments: string[] = [];

    entries.forEach(([, val], i) => {
      const start = accumulated;
      accumulated += (val / total) * 100;
      const color = colors[i % colors.length];
      segments.push(`${color} ${start}% ${accumulated}%`);
    });

    return `conic-gradient(${segments.join(', ')})`;
  }

  /** Couleurs pour la légende du donut */
  getDonutLegendColor(index: number): string {
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#3b82f6', '#ef4444', '#14b8a6'];
    return colors[index % colors.length];
  }

  /** Pourcentage pour la légende du donut */
  getReasonPercent(value: number): number {
    if (!this.stats?.reportsPerReason) return 0;
    const total = Object.values(this.stats.reportsPerReason).reduce((s, v) => s + v, 0);
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }

  /** Entrées Object.entries helper pour le template */
  objectEntries(obj: { [key: string]: number } | undefined): [string, number][] {
    if (!obj) return [];
    return Object.entries(obj);
  }
}
