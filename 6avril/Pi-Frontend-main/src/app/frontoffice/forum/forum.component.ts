import { Component, OnInit, OnDestroy, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ForumService, Post, Comment, Report } from './services/forum.service';
import { NotificationService, Notification } from './services/notification.service';
import { AuthService, User } from '../../shared/services/auth.service';

// Web Speech API type declarations
interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}
interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}
interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-forum',
  templateUrl: './forum.component.html',
  styleUrls: ['./forum.component.css']
})
export class ForumComponent implements OnInit, OnDestroy {
  // --- RECHERCHE, TRI, PAGINATION ---
  searchQuery: string = '';
  activeNav: string = 'new'; // Nouveau : gestion de l'onglet actif dans la sidebar
  sortBy: 'newest' | 'oldest' | 'most_liked' | 'most_commented' = 'newest';
  currentPage: number = 1;
  pageSize: number = 5;
  posts: Post[] = [];
  isLoading: boolean = true;

  // --- ÉTAT UTILISATEUR (Dynamique via AuthService) ---
  currentUser: User | null = null;
  currentUserId: string | null = null;
  isAdmin: boolean = false;
  private authSub!: Subscription;

  // --- LOGIQUE MODAL (POSTS) ---
  showModal: boolean = false;
  isEditing: boolean = false;
  editingPostId?: string;

  newPost: Post = {
    title: '',
    content: '',
    status: 'PUBLISHED'
  };

  // --- IMAGE UPLOAD ---
  selectedImageFile: File | null = null;
  imagePreviewUrl: string | null = null;
  isUploadingImage: boolean = false;

  // --- LOGIQUE COMMENTAIRES ---
  showComments: { [postId: string]: boolean } = {};      // Savoir si la section est ouverte par post
  postComments: { [postId: string]: Comment[] } = {};    // Stocker les commentaires chargés par post
  newCommentContent: { [postId: string]: string } = {};  // Texte saisi pour un nouveau commentaire par post

  editingCommentId: string | null = null; // ID du commentaire en cours d'édition
  editCommentText: string = '';           // Nouveau texte temporaire

  // --- LOGIQUE REPLIES (commentaire d'un commentaire) ---
  replyingToCommentId: string | null = null;
  replyContent: { [commentId: string]: string } = {};
  showReplies: { [commentId: string]: boolean } = {};

  editingReplyId: string | null = null;   // ID de la réponse en cours d'édition
  editReplyText: string = '';             // Texte temporaire de la réponse éditée

  // --- LOGIQUE SIGNALEMENT (REPORT) ---
  showReportModal: boolean = false;
  reportTargetPostId: string | null = null;
  reportReasons = [
    'Contenu inapproprié',
    'Spam ou publicité',
    'Haine ou discrimination',
    'Harcèlement',
    'Désinformation',
    'Violation des CGU',
    'Autre'
  ];
  reportForm = { reason: '', description: '' };
  isSubmittingReport = false;

  // --- SPEECH TO TEXT ---
  speechSupported = false;
  isRecording: { [field: string]: boolean } = {};
  speechLang: string = 'fr-FR';
  private speechRecognition: any = null;
  private activeField: string | null = null;
  speechInterimText: string = '';
  speechConfidence: number = 0;
  availableLanguages = [
    { code: 'fr-FR', label: 'Français', flag: '🇫🇷' },
    { code: 'en-US', label: 'English', flag: '🇺🇸' },
    { code: 'ar-SA', label: 'العربية', flag: '🇸🇦' },
    { code: 'es-ES', label: 'Español', flag: '🇪🇸' },
    { code: 'de-DE', label: 'Deutsch', flag: '🇩🇪' }
  ];

  // --- TEXT TO SPEECH ---
  ttsSupported = false;
  ttsSpeaking: { [postId: string]: boolean } = {};
  ttsPaused: { [postId: string]: boolean } = {};
  ttsSpeed: number = 1;
  private ttsUtterance: SpeechSynthesisUtterance | null = null;
  private ttsActivePostId: string | null = null;

  // --- TRANSLATION ---
  translateLang: string = 'en';
  translatedPosts: { [postId: string]: { title: string; content: string } } = {};
  isTranslating: { [postId: string]: boolean } = {};
  showTranslation: { [postId: string]: boolean } = {};
  translationLanguages = [
    { code: 'en', label: 'English', flag: '🇺🇸' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'ar', label: 'العربية', flag: '🇸🇦' },
    { code: 'es', label: 'Español', flag: '🇪🇸' },
    { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
    { code: 'it', label: 'Italiano', flag: '🇮🇹' },
    { code: 'pt', label: 'Português', flag: '🇵🇹' }
  ];

  // --- BOOKMARKS (📌) ---
  showOnlyBookmarks: boolean = false;

  // --- NOTIFICATIONS (🔔) ---
  showNotificationDropdown: boolean = false;

  // --- BAD WORDS ERROR ---
  badWordsError: string = '';
  commentBadWordsError: { [postId: string]: string } = {};

  // --- TOP CONTRIBUTEURS (🏆) ---
  topContributors: { userId: string; username: string; postCount: number; rank: number }[] = [];

  constructor(
    private forumService: ForumService,
    private authService: AuthService,
    private router: Router,
    private ngZone: NgZone,
    private http: HttpClient,
    public notificationService: NotificationService
  ) {
    // Check browser support for Web Speech API
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    this.speechSupported = !!SpeechRecognitionAPI;
    this.ttsSupported = 'speechSynthesis' in window;
  }

  ngOnInit(): void {
    // 1. Abonnement à l'état de l'utilisateur actif
    this.authSub = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.currentUserId = user ? user.id : null;
      this.isAdmin = this.authService.isAdmin();

      // 🔔 Start notification polling when user is logged in
      if (user) {
        this.notificationService.startPolling();
      } else {
        this.notificationService.stopPolling();
      }
    });

    // 2. Chargement initial du forum
    this.loadPosts();

    // 3. Chargement du top contributeurs
    this.loadTopContributors();
  }

  ngOnDestroy(): void {
    if (this.authSub) this.authSub.unsubscribe();
    this.notificationService.stopPolling();
    this.stopTTS();
  }

  // Vérifier l'authentification et rediriger si besoin avant une action sécurisée
  requireAuth(): boolean {
    if (!this.authService.isAuthenticated()) {
      alert("Vous devez être connecté pour interagir avec le forum.");
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  canModify(ownerId?: string): boolean {
    if (!this.currentUserId) return false;
    return this.currentUserId === ownerId || this.isAdmin;
  }

  // ════════════════════════════════════════════
  //   🏆 TOP CONTRIBUTEURS
  // ════════════════════════════════════════════

  loadTopContributors(): void {
    this.forumService.getTopContributors().subscribe({
      next: (data) => this.topContributors = data,
      error: () => {} // Silently fail — sidebar is non-critical
    });
  }

  getRankMedal(rank: number): string {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  }

  // ════════════════════════════════════════════
  //   LOGIQUE DES POSTS (CRUD)
  // ════════════════════════════════════════════

  loadPosts(): void {
    this.isLoading = true;
    this.forumService.getPosts().subscribe({
      next: (data) => {
        // Le sort peut p-e être géré côté back, mais côté front c'est bien aussi
        this.posts = data.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des posts', err);
        this.isLoading = false;
      }
    });
  }

  openCreateModal(): void {
    if (!this.requireAuth()) return;

    this.isEditing = false;
    this.editingPostId = undefined;
    this.newPost = { title: '', content: '', status: 'PUBLISHED' };
    this.selectedImageFile = null;
    this.imagePreviewUrl = null;
    this.showModal = true;
  }

  openEditModal(post: Post): void {
    if (!this.requireAuth()) return;

    this.isEditing = true;
    this.editingPostId = post.id;
    this.newPost = { ...post };

    // Réinitialiser le fichier sélectionné (on repart d'une page propre)
    this.selectedImageFile = null;

    // Si le post a déjà une image, on l'affiche en tant qu'aperçu existant
    this.imagePreviewUrl = this.getPostImageUrl(post);

    this.showModal = true;
  }

  closeModal(): void {
    this.stopSpeechRecognition(); // Stop any active recording when closing modal
    this.showModal = false;
  }

  isPostValid(): boolean {
    const titleLen = this.newPost.title?.trim().length || 0;
    const contentLen = this.newPost.content?.trim().length || 0;
    return titleLen >= 5 && titleLen <= 100 && contentLen >= 10 && contentLen <= 2000;
  }

  submitPost(): void {
    if (!this.requireAuth() || !this.isPostValid()) return;

    const doSubmit = () => {
      this.badWordsError = ''; // Clear previous error
      if (this.isEditing && this.editingPostId) {
        this.forumService.updatePost(this.editingPostId, this.newPost).subscribe({
          next: () => { this.closeModal(); this.loadPosts(); },
          error: (err) => {
            const msg = err?.error?.message || err?.error || '';
            if (typeof msg === 'string' && msg.includes('BAD_WORDS_DETECTED')) {
              this.badWordsError = '⚠️ Votre texte contient des mots inappropriés. Veuillez modifier votre contenu.';
            } else {
              alert('Erreur lors de la modification.');
            }
          }
        });
      } else {
        this.forumService.createPost(this.newPost).subscribe({
          next: () => {
            this.closeModal();
            alert('Votre discussion a été soumise avec succès ! Elle sera visible par la communauté dès qu\'un modérateur l\'aura approuvée.');
            this.loadPosts();
          },
          error: (err) => {
            const msg = err?.error?.message || err?.error || '';
            if (typeof msg === 'string' && msg.includes('BAD_WORDS_DETECTED')) {
              this.badWordsError = '⚠️ Votre texte contient des mots inappropriés. Veuillez modifier votre contenu.';
            } else {
              alert('Erreur lors de la création.');
            }
          }
        });
      }
    };

    // Si une image a été sélectionnée, on l'upload d'abord
    if (this.selectedImageFile) {
      this.isUploadingImage = true;
      this.forumService.uploadImage(this.selectedImageFile).subscribe({
        next: (response) => {
          this.newPost.imageUrl = response.url;  // Attacher l'URL reçue au post
          this.isUploadingImage = false;
          doSubmit();
        },
        error: () => {
          this.isUploadingImage = false;
          alert('Erreur lors de l\'upload de l\'image.');
        }
      });
    } else {
      doSubmit(); // Pas d'image, on soumet directement
    }
  }

  deletePost(id: string | undefined): void {
    if (!this.requireAuth() || !id) return;

    if (confirm('Es-tu sûr de vouloir supprimer cette discussion ?')) {
      this.forumService.deletePost(id).subscribe({
        next: () => this.loadPosts(),
        error: (err) => alert('Erreur lors de la suppression.')
      });
    }
  }

  reactToPost(id: string | undefined, reactionType: string = 'LIKE'): void {
    if (!this.requireAuth() || !id) return;

    const idx = this.posts.findIndex(p => p.id === id);
    if (idx === -1) return;

    const post = this.posts[idx];
    const previousReaction = post.currentUserReaction;

    // --- OPTIMISTIC UI INSTANTANÉE ---
    if (previousReaction === reactionType) {
      // Annuler la réaction (Toggle)
      post.currentUserReaction = undefined;
      post.likesCount = (post.likesCount || 1) - 1;
      if (post.reactionCounts && post.reactionCounts[reactionType]) {
        post.reactionCounts[reactionType]--;
      }
    } else {
      // Nouvelle réaction ou changement de réaction
      if (previousReaction) {
        // Décrémenter l'ancienne
        if (post.reactionCounts && post.reactionCounts[previousReaction]) {
          post.reactionCounts[previousReaction]--;
        }
      } else {
        // Nouveau Like total
        post.likesCount = (post.likesCount || 0) + 1;
      }
      
      // Assigner la nouvelle
      post.currentUserReaction = reactionType;
      if (!post.reactionCounts) post.reactionCounts = {};
      post.reactionCounts[reactionType] = (post.reactionCounts[reactionType] || 0) + 1;
    }

    // Appel serveur silencieux pour synchroniser
    this.forumService.reactToPost(id, reactionType).subscribe({
      next: (updatedPost) => {
        // On resynchronise juste pour corriger s'il y a eu des votes concurrents
        this.posts[idx].likesCount = updatedPost.likesCount;
        this.posts[idx].reactionCounts = updatedPost.reactionCounts;
        this.posts[idx].currentUserReaction = updatedPost.currentUserReaction;
      },
      error: () => {
        alert('Erreur réseau. Impossible d\'enregistrer la réaction.');
        // Un rollback propre demanderait de garder la copie original, recharger les posts
        this.loadPosts(); 
      }
    });
  }

  // --- Helpers d'affichage système Réactions (Facebook clone) ---
  getReactionColor(reactionType?: string): string {
    switch(reactionType) {
      case 'LIKE': return '#2078F4'; // Bleu FB
      case 'LOVE': return '#F33E58'; // Rouge
      case 'HAHA':
      case 'WOW':
      case 'SAD':
      case 'ANGRY': return '#F7B125'; // Jaune émoji
      default: return 'var(--text-secondary)'; // Gris par défaut
    }
  }

  getReactionText(reactionType?: string): string {
    switch(reactionType) {
      case 'LIKE': return 'J\'aime';
      case 'LOVE': return 'J\'adore';
      case 'HAHA': return 'Haha';
      case 'WOW': return 'Wouah';
      case 'SAD': return 'Triste';
      case 'ANGRY': return 'Grrr';
      default: return 'J\'aime';
    }
  }

  getReactionEmoji(reactionType?: string): string {
    switch(reactionType) {
      case 'LIKE': return '👍';
      case 'LOVE': return '❤️';
      case 'HAHA': return '😂';
      case 'WOW': return '😮';
      case 'SAD': return '😢';
      case 'ANGRY': return '😡';
      default: return '👍'; // Par défaut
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

  // ════════════════════════════════════════════
  //   LOGIQUE DES COMMENTAIRES
  // ════════════════════════════════════════════

  toggleComments(postId: string | undefined): void {
    if (!postId) return;
    this.showComments[postId] = !this.showComments[postId];

    // Charger les commentaires s'ils ne sont pas déjà en mémoire
    if (this.showComments[postId] && !this.postComments[postId]) {
      this.loadComments(postId);
    }
  }

  loadComments(postId: string): void {
    this.forumService.getCommentsByPost(postId).subscribe({
      next: (comments) => {
        this.postComments[postId] = comments;
      },
      error: (err) => console.error('Erreur chargement commentaires', err)
    });
  }

  submitComment(postId: string | undefined): void {
    if (!this.requireAuth() || !postId) return;
    
    const content = this.newCommentContent[postId]?.trim() || '';
    this.commentBadWordsError[postId] = ''; // Clear previous error

    if (content.length >= 3) {
      this.forumService.createComment(postId, content).subscribe({
        next: (newComment) => {
          if (!this.postComments[postId]) { this.postComments[postId] = []; }
          if(this.currentUser) {
             newComment.username = this.currentUser.username;
          }
          this.postComments[postId].push(newComment);
          this.newCommentContent[postId] = '';
          this.commentBadWordsError[postId] = '';
          
          const postIdx = this.posts.findIndex(p => p.id === postId);
          if (postIdx !== -1) this.posts[postIdx].commentsCount = (this.posts[postIdx].commentsCount || 0) + 1;
        },
        error: (err) => {
          const msg = err?.error?.message || err?.error || '';
          if (typeof msg === 'string' && msg.includes('BAD_WORDS_DETECTED')) {
            this.commentBadWordsError[postId] = '⚠️ Votre commentaire contient des mots inappropriés. Veuillez modifier votre texte.';
            // Auto-dismiss after 6 seconds
            setTimeout(() => { this.commentBadWordsError[postId] = ''; }, 6000);
          } else {
            this.commentBadWordsError[postId] = '❌ Une erreur est survenue. Veuillez réessayer.';
            setTimeout(() => { this.commentBadWordsError[postId] = ''; }, 4000);
          }
        }
      });
    }
  }

  startEditComment(comment: Comment): void {
    if (!this.requireAuth()) return;
    this.editingCommentId = comment.id || null;
    this.editCommentText = comment.content;
  }

  saveEditComment(postId: string, commentId: string): void {
    if (!this.requireAuth() || this.editCommentText.trim().length < 3) return;
    this.commentBadWordsError[postId] = '';

    this.forumService.updateComment(commentId, this.editCommentText.trim()).subscribe({
      next: (updatedComment) => {
        const index = this.postComments[postId].findIndex(c => c.id === commentId);
        if (index !== -1) {
          this.postComments[postId][index].content = updatedComment.content;
        }
        this.editingCommentId = null;
        this.commentBadWordsError[postId] = '';
      },
      error: (err) => {
        const msg = err?.error?.message || err?.error || '';
        if (typeof msg === 'string' && msg.includes('BAD_WORDS_DETECTED')) {
          this.commentBadWordsError[postId] = '⚠️ Votre commentaire contient des mots inappropriés. Veuillez modifier votre texte.';
          setTimeout(() => { this.commentBadWordsError[postId] = ''; }, 6000);
        } else {
          this.commentBadWordsError[postId] = '❌ Une erreur est survenue. Veuillez réessayer.';
          setTimeout(() => { this.commentBadWordsError[postId] = ''; }, 4000);
        }
      }
    });
  }

  cancelEditComment(): void {
    this.editingCommentId = null;
  }

  deleteComment(postId: string | undefined, commentId: string | undefined): void {
    if (!this.requireAuth() || !postId || !commentId) return;

    if (confirm('Supprimer ce commentaire ?')) {
      this.forumService.deleteComment(commentId).subscribe({
        next: () => {
          this.postComments[postId] = this.postComments[postId].filter(c => c.id !== commentId);
          // Maj du compteur
          const postIdx = this.posts.findIndex(p => p.id === postId);
          if (postIdx !== -1 && this.posts[postIdx].commentsCount! > 0) {
            this.posts[postIdx].commentsCount! -= 1;
          }
        },
        error: (err) => alert('Erreur lors de la suppression du commentaire.')
      });
    }
  }

  // ════════════════════════════════════════════
  //   LOGIQUE REPLIES
  // ════════════════════════════════════════════

  startReply(commentId: string): void {
    if (!this.requireAuth()) return;
    // Ouvrir/fermer le champ de réponse pour ce commentaire
    this.replyingToCommentId = this.replyingToCommentId === commentId ? null : commentId;
    // S'assurer que les réponses sont visibles quand on commence à répondre
    if (this.replyingToCommentId) {
      this.showReplies[commentId] = true;
    }
  }

  cancelReply(): void {
    this.replyingToCommentId = null;
  }

  toggleReplies(commentId: string): void {
    this.showReplies[commentId] = !this.showReplies[commentId];
  }

  submitReply(postId: string | undefined, parentCommentId: string): void {
    if (!this.requireAuth() || !postId) return;
    const content = this.replyContent[parentCommentId]?.trim() || '';
    if (content.length < 3) return;

    this.forumService.createComment(postId, content, parentCommentId).subscribe({
      next: (newReply) => {
        // Enrichir la réponse avec le nom de l'utilisateur actuel pour l'UI immédiate
        if (this.currentUser) {
          newReply.username = this.currentUser.username;
        }

        // Ajouter la réponse dans le tableau replies du commentaire parent local
        const parentComment = this.postComments[postId]?.find(c => c.id === parentCommentId);
        if (parentComment) {
          if (!parentComment.replies) parentComment.replies = [];
          parentComment.replies.push(newReply);
        }

        // Afficher les réponses & vider le champ
        this.showReplies[parentCommentId] = true;
        this.replyContent[parentCommentId] = '';
        this.replyingToCommentId = null;
      },
      error: () => alert('Erreur lors de l\'envoi de la réponse.')
    });
  }

  deleteReply(postId: string, parentCommentId: string, replyId: string): void {
    if (!this.requireAuth()) return;
    if (confirm('Supprimer cette réponse ?')) {
      this.forumService.deleteComment(replyId).subscribe({
        next: () => {
          const parentComment = this.postComments[postId]?.find(c => c.id === parentCommentId);
          if (parentComment?.replies) {
            parentComment.replies = parentComment.replies.filter(r => r.id !== replyId);
          }
        },
        error: () => alert('Erreur lors de la suppression.')
      });
    }
  }

  // ─── Recherche + Tri + Pagination ───

  get filteredAndSorted(): Post[] {
    let list = [...this.posts];

    // Filtre "Mes posts"
    if (this.activeNav === 'my-posts' && this.currentUserId) {
      list = list.filter(p => p.userId === this.currentUserId);
    }

    // Recherche textuelle
    const q = this.searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        (p.username || '').toLowerCase().includes(q)
      );
    }

    // Tri
    switch (this.sortBy) {
      case 'oldest':        list.sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()); break;
      case 'most_liked':    list.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0)); break;
      case 'most_commented':list.sort((a, b) => (b.commentsCount || 0) - (a.commentsCount || 0)); break;
      default:              list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()); break;
    }
    return list;
  }

  get totalPages(): number {
    return Math.ceil(this.filteredAndSorted.length / this.pageSize);
  }

  get paginatedPosts(): Post[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredAndSorted.slice(start, start + this.pageSize);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onSearchChange(): void {
    this.currentPage = 1; // Reset page when searching
  }

  onSortChange(): void {
    this.currentPage = 1; // Reset page when sorting
  }

  // --- Image upload handler ---
  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (!file.type.startsWith('image/')) {
        alert('Veuillez sélectionner une image valide.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('L\'image ne doit pas dépasser 5 Mo.');
        return;
      }
      this.selectedImageFile = file;
      // Prévisualisation locale instantanée
      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagePreviewUrl = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeSelectedImage(): void {
    this.selectedImageFile = null;
    this.imagePreviewUrl = null;
    // On envoie "" (chaîne vide) pour signaler au backend de supprimer l'image existante
    this.newPost.imageUrl = '';
  }

  getPostImageUrl(post: Post): string | null {
    if (!post.imageUrl) return null;
    // Si l'URL est relative, on préfixe avec le baseUrl du backend
    if (post.imageUrl.startsWith('/')) {
      const base = (window as any)['env']?.apiBaseUrl || 'http://localhost:8082';
      return base + post.imageUrl;
    }
    return post.imageUrl;
  }

  // REPORT
  openReportModal(postId: string): void {
    if (!this.requireAuth()) return;
    this.reportTargetPostId = postId;
    this.reportForm = { reason: '', description: '' };
    this.showReportModal = true;
  }

  closeReportModal(): void {
    this.showReportModal = false;
    this.reportTargetPostId = null;
  }

  submitReport(): void {
    if (!this.reportTargetPostId || !this.reportForm.reason) return;
    this.isSubmittingReport = true;
    const report = { postId: this.reportTargetPostId, reason: this.reportForm.reason, description: this.reportForm.description || undefined };
    this.forumService.createReport(report).subscribe({
      next: () => { this.isSubmittingReport = false; this.closeReportModal(); },
      error: () => { this.isSubmittingReport = false; }
    });
  }

  // ─── Edition des Replies ───
  startEditReply(reply: any): void {
    this.editingReplyId = reply.id;
    this.editReplyText = reply.content;
  }

  cancelEditReply(): void {
    this.editingReplyId = null;
    this.editReplyText = '';
  }

  saveEditReply(postId: string, parentCommentId: string, reply: any): void {
    if (this.editReplyText.trim().length < 3 || !reply.id) return;
    this.forumService.updateComment(reply.id, this.editReplyText.trim()).subscribe({
      next: (updated) => {
        reply.content = updated.content;
        this.cancelEditReply();
      },
      error: () => alert('Erreur lors de la modification de la reponse.')
    });
  }

  // ─── LOGIQUE DES SIDEBARS (Nouveau) ───

  getTrendingPosts(): Post[] {
    return [...this.posts]
      .sort((a, b) => ((b.likesCount || 0) + (b.commentsCount || 0)) - ((a.likesCount || 0) + (a.commentsCount || 0)))
      .slice(0, 3);
  }

  getRecentActivity(): any[] {
    // On simule une activité récente basée sur les derniers posts
    return this.posts.slice(0, 4).map(p => ({
      user: p.username || 'Voyageur',
      action: 'a partagé une nouvelle histoire',
      title: p.title,
      time: p.createdAt
    }));
  }

  getForumStats() {
    const uniqueAuthors = new Set(this.posts.map(p => p.userId)).size;
    return {
      totalPosts: this.posts.length,
      topics: Math.ceil(this.posts.length * 1.2), // Estimation plus réaliste
      members: uniqueAuthors || 0
    };
  }

  getUserProfileStats() {
    if (!this.currentUserId) return { posts: 0, likes: 0 };
    const myPosts = this.posts.filter(p => p.userId === this.currentUserId);
    return {
      posts: myPosts.length,
      likes: myPosts.reduce((acc, p) => acc + (p.likesCount || 0), 0)
    };
  }

  onSidebarNavClick(filter: string): void {
    if (filter === 'my-posts' && !this.requireAuth()) return;
    
    this.activeNav = filter;
    if (filter === 'top') {
      this.sortBy = 'most_liked';
      this.onSortChange();
    } else if (filter === 'new' || filter === 'my-posts') {
      this.sortBy = 'newest';
      this.onSortChange();
    }
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollToPost(postId: string): void {
    const element = document.getElementById('post-' + postId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Optionnel: petit effet visuel de flash sur le post cible
      element.classList.add('post-highlight');
      setTimeout(() => element.classList.remove('post-highlight'), 2000);
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  SPEECH TO TEXT (Web Speech API — 100% Gratuit)
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Start speech recognition for a specific field ('title' or 'content').
   * Uses the browser's built-in SpeechRecognition API.
   */
  startSpeechRecognition(field: 'title' | 'content'): void {
    if (!this.speechSupported) {
      alert('Votre navigateur ne supporte pas la reconnaissance vocale. Utilisez Chrome, Edge ou Safari.');
      return;
    }

    // If already recording this field, stop it
    if (this.isRecording[field]) {
      this.stopSpeechRecognition();
      return;
    }

    // If recording another field, stop it first
    if (this.activeField) {
      this.stopSpeechRecognition();
    }

    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    this.speechRecognition = new SpeechRecognitionAPI();

    this.speechRecognition.lang = this.speechLang;
    this.speechRecognition.continuous = true;
    this.speechRecognition.interimResults = true;
    this.speechRecognition.maxAlternatives = 1;

    this.activeField = field;
    this.isRecording[field] = true;
    this.speechInterimText = '';
    this.speechConfidence = 0;

    this.speechRecognition.onresult = (event: SpeechRecognitionEvent) => {
      this.ngZone.run(() => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
            this.speechConfidence = Math.round(result[0].confidence * 100);
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        // Show interim text as live preview
        this.speechInterimText = interimTranscript;

        // When we get a final result, append it to the field
        if (finalTranscript) {
          this.appendSpeechText(field, finalTranscript);
          this.speechInterimText = '';
        }
      });
    };

    this.speechRecognition.onerror = (event: any) => {
      this.ngZone.run(() => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          alert('Accès au microphone refusé. Veuillez autoriser l\'accès au microphone dans les paramètres de votre navigateur.');
        }
        this.stopSpeechRecognition();
      });
    };

    this.speechRecognition.onend = () => {
      this.ngZone.run(() => {
        // If still marked as recording, the recognition ended unexpectedly
        // (e.g., silence timeout). Restart it for continuous experience.
        if (this.isRecording[field] && this.activeField === field) {
          try {
            this.speechRecognition.start();
          } catch (e) {
            this.stopSpeechRecognition();
          }
        }
      });
    };

    try {
      this.speechRecognition.start();
    } catch (e) {
      console.error('Failed to start speech recognition:', e);
      this.stopSpeechRecognition();
    }
  }

  /**
   * Stop all speech recognition.
   */
  stopSpeechRecognition(): void {
    if (this.speechRecognition) {
      // Clear the recording flag first so onend doesn't restart
      const wasField = this.activeField;
      if (wasField) {
        this.isRecording[wasField] = false;
      }
      this.activeField = null;
      this.speechInterimText = '';

      try {
        this.speechRecognition.stop();
      } catch (e) {
        // Already stopped
      }
      this.speechRecognition = null;
    }
  }

  /**
   * Append transcribed text to the appropriate field.
   */
  private appendSpeechText(field: 'title' | 'content', text: string): void {
    const trimmedText = text.trim();
    if (!trimmedText) return;

    if (field === 'title') {
      const current = this.newPost.title || '';
      const separator = current.length > 0 && !current.endsWith(' ') ? ' ' : '';
      // Title max 100 chars
      this.newPost.title = (current + separator + trimmedText).substring(0, 100);
    } else if (field === 'content') {
      const current = this.newPost.content || '';
      const separator = current.length > 0 && !current.endsWith(' ') ? ' ' : '';
      // Content max 2000 chars
      this.newPost.content = (current + separator + trimmedText).substring(0, 2000);
    }
  }

  /**
   * Get the flag for current speech language.
   */
  getCurrentLangFlag(): string {
    const lang = this.availableLanguages.find(l => l.code === this.speechLang);
    return lang ? lang.flag : '🌐';
  }

  /**
   * Check if any field is currently recording.
   */
  isAnyRecording(): boolean {
    return Object.values(this.isRecording).some(v => v);
  }

  // ════════════════════════════════════════════════════════════════════════
  //  TEXT TO SPEECH (SpeechSynthesis API — 100% Gratuit)
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Start reading a post aloud using browser SpeechSynthesis.
   */
  speakPost(post: Post): void {
    if (!this.ttsSupported || !post.id) return;

    // If already speaking this post, toggle pause/resume
    if (this.ttsActivePostId === post.id) {
      if (this.ttsPaused[post.id]) {
        window.speechSynthesis.resume();
        this.ttsPaused[post.id] = false;
        return;
      }
      if (this.ttsSpeaking[post.id]) {
        window.speechSynthesis.pause();
        this.ttsPaused[post.id] = true;
        return;
      }
    }

    // Stop any current speech
    this.stopTTS();

    const textToRead = `${post.title}. ${post.content}`;
    this.ttsUtterance = new SpeechSynthesisUtterance(textToRead);
    this.ttsUtterance.lang = this.getTTSLang();
    this.ttsUtterance.rate = this.ttsSpeed;
    this.ttsUtterance.pitch = 1;

    this.ttsActivePostId = post.id;
    this.ttsSpeaking[post.id] = true;
    this.ttsPaused[post.id] = false;

    this.ttsUtterance.onend = () => {
      this.ngZone.run(() => {
        if (post.id) {
          this.ttsSpeaking[post.id] = false;
          this.ttsPaused[post.id] = false;
        }
        this.ttsActivePostId = null;
        this.ttsUtterance = null;
      });
    };

    this.ttsUtterance.onerror = () => {
      this.ngZone.run(() => {
        this.stopTTS();
      });
    };

    window.speechSynthesis.speak(this.ttsUtterance);
  }

  /**
   * Stop all text-to-speech.
   */
  stopTTS(): void {
    window.speechSynthesis.cancel();
    if (this.ttsActivePostId) {
      this.ttsSpeaking[this.ttsActivePostId] = false;
      this.ttsPaused[this.ttsActivePostId] = false;
    }
    this.ttsActivePostId = null;
    this.ttsUtterance = null;
  }

  /**
   * Get TTS language code (short format for SpeechSynthesis).
   */
  private getTTSLang(): string {
    // Use the translate language setting for TTS too
    const langMap: { [key: string]: string } = {
      'fr': 'fr-FR', 'en': 'en-US', 'ar': 'ar-SA',
      'es': 'es-ES', 'de': 'de-DE', 'it': 'it-IT', 'pt': 'pt-PT'
    };
    return langMap[this.translateLang] || 'fr-FR';
  }

  /**
   * Get TTS button icon state for a post.
   */
  getTTSState(postId: string): 'idle' | 'playing' | 'paused' {
    if (!this.ttsSpeaking[postId]) return 'idle';
    if (this.ttsPaused[postId]) return 'paused';
    return 'playing';
  }

  // ════════════════════════════════════════════════════════════════════════
  //  TRANSLATION (MyMemory API — 100% Gratuit)
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Translate a post's title and content using MyMemory free API.
   */
  translatePost(post: Post): void {
    if (!post.id) return;

    // Toggle off if already showing
    if (this.showTranslation[post.id]) {
      this.showTranslation[post.id] = false;
      return;
    }

    // If already translated to same language, just show
    if (this.translatedPosts[post.id]) {
      this.showTranslation[post.id] = true;
      return;
    }

    this.isTranslating[post.id] = true;

    const targetLang = this.translateLang;

    // Use 'autodetect' as source — MyMemory handles detection natively
    const langPair = `autodetect|${targetLang}`;

    // Translate title and content in parallel
    const titlePromise = this.callMyMemoryAPI(post.title, langPair);
    const contentPromise = this.callMyMemoryAPI(post.content, langPair);

    Promise.all([titlePromise, contentPromise]).then(([translatedTitle, translatedContent]) => {
      this.ngZone.run(() => {
        this.translatedPosts[post.id!] = {
          title: translatedTitle,
          content: translatedContent
        };
        this.showTranslation[post.id!] = true;
        this.isTranslating[post.id!] = false;
      });
    }).catch(() => {
      this.ngZone.run(() => {
        this.isTranslating[post.id!] = false;
        alert('Erreur lors de la traduction. Veuillez réessayer.');
      });
    });
  }

  /**
   * Translate immediately when a language is selected from the popover.
   */
  onTranslateLangChange(post: Post): void {
    if (!post.id) return;
    // Clear cached translation and re-translate immediately
    delete this.translatedPosts[post.id];
    this.showTranslation[post.id] = false; // Reset so translatePost doesn't toggle off
    this.translatePost(post);
  }

  /**
   * Call MyMemory Translation API.
   * Free tier: up to 5000 chars/day without authentication.
   */
  private callMyMemoryAPI(text: string, langPair: string): Promise<string> {
    if (!text || text.trim().length === 0) return Promise.resolve('');

    // MyMemory has a 500 char limit per request, split if needed
    const chunks = this.splitIntoChunks(text, 450);
    const promises = chunks.map(chunk => {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(langPair)}`;
      return this.http.get<any>(url).toPromise().then((res: any) => {
        if (res?.responseStatus === 200 && res?.responseData?.translatedText) {
          return res.responseData.translatedText;
        }
        return chunk; // Fallback to original
      });
    });

    return Promise.all(promises).then(results => results.join(' '));
  }

  /**
   * Split text into chunks respecting word boundaries.
   */
  private splitIntoChunks(text: string, maxLen: number): string[] {
    if (text.length <= maxLen) return [text];
    const chunks: string[] = [];
    let remaining = text;
    while (remaining.length > 0) {
      if (remaining.length <= maxLen) {
        chunks.push(remaining);
        break;
      }
      let splitAt = remaining.lastIndexOf(' ', maxLen);
      if (splitAt <= 0) splitAt = maxLen;
      chunks.push(remaining.substring(0, splitAt));
      remaining = remaining.substring(splitAt).trim();
    }
    return chunks;
  }

  /**
   * Simple language detection heuristic.
   */
  private detectLang(text: string): string {
    if (!text) return 'fr';
    // Arabic unicode range
    if (/[\u0600-\u06FF]/.test(text)) return 'ar';
    // Check for common French words
    const frWords = ['le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'et', 'est', 'dans', 'pour', 'que', 'qui', 'sur', 'avec'];
    const enWords = ['the', 'is', 'are', 'was', 'were', 'have', 'has', 'with', 'this', 'that', 'from', 'for', 'but', 'not'];
    const words = text.toLowerCase().split(/\s+/);
    const frCount = words.filter(w => frWords.includes(w)).length;
    const enCount = words.filter(w => enWords.includes(w)).length;
    if (enCount > frCount) return 'en';
    return 'fr'; // Default
  }

  /**
   * Get translation language flag.
   */
  getTranslateLangFlag(): string {
    const lang = this.translationLanguages.find(l => l.code === this.translateLang);
    return lang ? lang.flag : '🌐';
  }

  // ════════════════════════════════════════════════════════════════════════
  //  📌 BOOKMARKS
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Toggle bookmark on a post (optimistic UI).
   */
  toggleBookmark(post: Post): void {
    if (!this.requireAuth() || !post.id) return;

    // Optimistic update
    const wasBookmarked = post.bookmarked || false;
    post.bookmarked = !wasBookmarked;
    post.bookmarkCount = (post.bookmarkCount || 0) + (wasBookmarked ? -1 : 1);

    this.forumService.toggleBookmark(post.id).subscribe({
      next: (res) => {
        post.bookmarked = res.bookmarked;
        post.bookmarkCount = res.bookmarkCount;
      },
      error: () => {
        // Revert on error
        post.bookmarked = wasBookmarked;
        post.bookmarkCount = (post.bookmarkCount || 0) + (wasBookmarked ? 1 : -1);
      }
    });
  }

  /**
   * Toggle bookmark filter view.
   */
  toggleBookmarkFilter(): void {
    this.showOnlyBookmarks = !this.showOnlyBookmarks;
  }

  /**
   * Get filtered posts based on bookmark filter.
   */
  getDisplayedPosts(): Post[] {
    if (this.showOnlyBookmarks) {
      // When showing bookmarks, filter from ALL posts (not paginated)
      return this.filteredAndSorted.filter(p => p.bookmarked);
    }
    return this.paginatedPosts;
  }

  // ════════════════════════════════════════════════════════════════════════
  //  🤖 SENTIMENT HELPERS
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Get sentiment emoji for display.
   */
  getSentimentEmoji(sentiment?: string): string {
    switch (sentiment) {
      case 'POSITIVE': return '😊';
      case 'NEGATIVE': return '😠';
      case 'NEUTRAL': return '😐';
      default: return '';
    }
  }

  /**
   * Get sentiment label.
   */
  getSentimentLabel(sentiment?: string): string {
    switch (sentiment) {
      case 'POSITIVE': return 'Positif';
      case 'NEGATIVE': return 'Négatif';
      case 'NEUTRAL': return 'Neutre';
      default: return '';
    }
  }

  /**
   * Get sentiment CSS class.
   */
  getSentimentClass(sentiment?: string): string {
    switch (sentiment) {
      case 'POSITIVE': return 'sentiment-positive';
      case 'NEGATIVE': return 'sentiment-negative';
      case 'NEUTRAL': return 'sentiment-neutral';
      default: return '';
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  //  🔔 NOTIFICATIONS
  // ════════════════════════════════════════════════════════════════════════

  /**
   * Toggle notification dropdown.
   */
  toggleNotifications(): void {
    this.showNotificationDropdown = !this.showNotificationDropdown;
    if (this.showNotificationDropdown) {
      this.notificationService.fetchNotifications();
    }
  }

  /**
   * Mark a notification as read and navigate to the post.
   */
  onNotificationClick(notification: any): void {
    if (!notification.read) {
      this.notificationService.markAsRead(notification.id).subscribe(() => {
        notification.read = true;
        this.notificationService.unreadCount = Math.max(0, this.notificationService.unreadCount - 1);
      });
    }
    this.showNotificationDropdown = false;
    // Scroll to the post if on the same page
    if (notification.postId) {
      const el = document.getElementById('post-' + notification.postId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('post-highlight');
        setTimeout(() => el.classList.remove('post-highlight'), 3000);
      }
    }
  }

  /**
   * Mark all notifications as read.
   */
  markAllNotificationsRead(): void {
    this.notificationService.markAllAsRead().subscribe(() => {
      this.notificationService.unreadCount = 0;
      this.notificationService.notifications.forEach(n => n.read = true);
    });
  }

  /**
   * Close notification dropdown when clicking outside.
   */
  closeNotificationsOnOutsideClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.notification-container')) {
      this.showNotificationDropdown = false;
    }
  }
}
