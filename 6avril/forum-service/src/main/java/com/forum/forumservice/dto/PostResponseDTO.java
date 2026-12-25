package com.forum.forumservice.dto;

import com.forum.forumservice.enums.PostStatus;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * DTO de réponse enrichi pour un Post.
 * Contient les infos du post + les données utilisateur (username, email).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PostResponseDTO {

    private UUID id;
    private UUID userId;
    private String username;
    private String email;

    private String title;
    private String content;
    private PostStatus status;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private boolean deleted;
    private LocalDateTime deletedAt;

    private Integer viewsCount;
    private Integer likesCount; // On garde pour retro compatibilité (total global)
    private int commentsCount;
    private String imageUrl;

    // 🔥 Système de Réactions Dynamiques
    private java.util.Map<com.forum.forumservice.enums.ReactionType, Long> reactionCounts;
    private com.forum.forumservice.enums.ReactionType currentUserReaction;
}
