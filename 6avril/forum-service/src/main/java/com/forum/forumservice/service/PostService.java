package com.forum.forumservice.service;

import com.forum.forumservice.client.UserClient;
import com.forum.forumservice.dto.PostResponseDTO;
import com.forum.forumservice.dto.UserDTO;
import com.forum.forumservice.entity.Post;
import com.forum.forumservice.entity.PostReaction;
import com.forum.forumservice.enums.PostStatus;
import com.forum.forumservice.enums.ReactionType;
import com.forum.forumservice.repository.PostReactionRepository;
import com.forum.forumservice.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PostService {
    private final PostReactionRepository postReactionRepository;
    private final PostRepository postRepository;
    private final UserClient userClient;
    private final com.forum.forumservice.config.AuthHelper authHelper;

    // ═══════════════════════════════════════════════════════════════════════
    //  CRUD
    // ═══════════════════════════════════════════════════════════════════════

    // 🔥 CREATE
    public Post createPost(Post post, UUID userId) {
        post.setUserId(userId);
        post.setCreatedAt(LocalDateTime.now());
        post.setUpdatedAt(null);
        post.setDeleted(false);
        post.setDeletedAt(null);
        post.setLikesCount(0);
        post.setViewsCount(0);
        post.setStatus(PostStatus.PENDING); // Modération par défaut

        return postRepository.save(post);
    }

    // 🔥 GET ALL (only active posts) — enrichi avec user info
    public List<PostResponseDTO> getAllPostsEnriched() {
        List<Post> posts = postRepository.findByStatusAndDeletedFalse(PostStatus.PUBLISHED);
        return enrichPosts(posts);
    }

    // 🔥 GET ALL FOR ADMIN (all active posts regardless of status) — enrichi
    public List<PostResponseDTO> getAllPostsForAdmin() {
        List<Post> posts = postRepository.findByDeletedFalse();
        return enrichPosts(posts);
    }

    // 🔥 GET BY ID — enrichi avec user info
    public PostResponseDTO getPostByIdEnriched(UUID id) {
        Post post = getPostById(id);
        return enrichPost(post);
    }

    // 🔥 GET BY ID (raw — pour usage interne / update)
    public Post getPostById(UUID id) {
        return postRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Post not found or deleted"));
    }

    // 🔥 UPDATE (owner ou admin)
    public Post updatePost(UUID id, Post updatedPost, UUID userId, boolean isAdmin) {
        Post post = getPostById(id);

        // ── Vérification propriétaire ou admin ──
        if (!post.getUserId().equals(userId) && !isAdmin) {
            throw new RuntimeException("Forbidden: you are not the owner of this post");
        }

        if (updatedPost.getTitle() != null) {
            post.setTitle(updatedPost.getTitle());
        }

        if (updatedPost.getContent() != null) {
            post.setContent(updatedPost.getContent());
        }

        if (updatedPost.getStatus() != null) {
            post.setStatus(updatedPost.getStatus());
        }

        // 🔥 Mise à jour de l'image :
        // - Nouvelle URL fournie → on la remplace
        // - Chaîne vide ("") → on supprime l'image existante
        // - null → on ne touche pas à l'image existante (aucune modification souhaitée)
        if (updatedPost.getImageUrl() != null) {
            post.setImageUrl(updatedPost.getImageUrl().isBlank() ? null : updatedPost.getImageUrl());
        }

        post.setUpdatedAt(LocalDateTime.now());

        return postRepository.save(post);
    }

    // 🔥 CHANGE STATUS ONLY (admin)
    public Post changePostStatus(UUID id, PostStatus newStatus) {
        Post post = getPostById(id);
        post.setStatus(newStatus);
        post.setUpdatedAt(LocalDateTime.now());
        return postRepository.save(post);
    }

    // 🔥 SOFT DELETE (owner ou admin)
    public void deletePost(UUID id, UUID userId, boolean isAdmin) {
        Post post = getPostById(id);

        if (!post.getUserId().equals(userId) && !isAdmin) {
            throw new RuntimeException("Forbidden: you are not the owner of this post");
        }

        post.setDeleted(true);
        post.setDeletedAt(LocalDateTime.now());
        post.setStatus(PostStatus.DELETED);

        postRepository.save(post);
    }

    // 🔥 GET POSTS BY USER — enrichi
    public List<PostResponseDTO> getPostsByUserEnriched(UUID userId) {
        List<Post> posts = postRepository.findByUserIdAndDeletedFalse(userId);
        return enrichPosts(posts);
    }

    // 🔥 GET DELETED POSTS
    public List<Post> getDeletedPosts() {
        return postRepository.findByDeletedTrue();
    }

    // 🔥 PAGINATION (only PUBLIC PUBLISHED posts) — enrichi
    public Page<PostResponseDTO> getPostsPaginatedEnriched(int page, int size) {
        Page<Post> posts = postRepository.findByStatusAndDeletedFalse(PostStatus.PUBLISHED, PageRequest.of(page, size));
        return posts.map(this::enrichPost);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  REACTIONS
    // ═══════════════════════════════════════════════════════════════════════

    public PostResponseDTO reactToPost(UUID postId, ReactionType reactionType, UUID userId) {
        Post post = getPostById(postId);
        Optional<PostReaction> existingReaction = postReactionRepository.findByPostIdAndUserId(postId, userId);

        if (existingReaction.isPresent()) {
            PostReaction reaction = existingReaction.get();
            if (reaction.getType().equals(reactionType)) {
                postReactionRepository.delete(reaction);
            } else {
                reaction.setType(reactionType);
                postReactionRepository.save(reaction);
            }
        } else {
            PostReaction newReaction = PostReaction.builder()
                    .postId(postId)
                    .userId(userId)
                    .type(reactionType)
                    .build();
            postReactionRepository.save(newReaction);
        }

        int totalReactions = (int) postReactionRepository.countByPostId(postId);
        post.setLikesCount(totalReactions);
        postRepository.save(post);

        return enrichPost(post);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  ENRICHISSEMENT AVEC DONNÉES UTILISATEUR
    // ═══════════════════════════════════════════════════════════════════════

    private List<PostResponseDTO> enrichPosts(List<Post> posts) {
        // ── Batch : collecter tous les userIds uniques ──
        Set<UUID> userIds = posts.stream()
                .map(Post::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        // ── Récupérer tous les users en une seule passe ──
        Map<UUID, UserDTO> userCache = new HashMap<>();
        for (UUID uid : userIds) {
            try {
                userCache.put(uid, userClient.getUserById(uid));
            } catch (Exception e) {
                userCache.put(uid, fallbackUser(uid));
            }
        }

        return posts.stream()
                .map(post -> mapToResponse(post, userCache.getOrDefault(post.getUserId(), fallbackUser(post.getUserId()))))
                .collect(Collectors.toList());
    }

    private PostResponseDTO enrichPost(Post post) {
        UserDTO user;
        try {
            user = userClient.getUserById(post.getUserId());
        } catch (Exception e) {
            user = fallbackUser(post.getUserId());
        }
        return mapToResponse(post, user);
    }

    private PostResponseDTO mapToResponse(Post post, UserDTO user) {
        // 🔥 Récupérer toutes les réactions du post
        List<PostReaction> reactions = postReactionRepository.findByPostId(post.getId());

        // Compter les réactions par type
        Map<ReactionType, Long> counts = reactions.stream()
                .collect(Collectors.groupingBy(PostReaction::getType, Collectors.counting()));

        // Trouver la réaction de l'utilisateur courant, s'il y en a un
        UUID currentUserId = authHelper.getCurrentUserIdOrNull();
        ReactionType myReaction = null;
        if (currentUserId != null) {
            myReaction = reactions.stream()
                    .filter(r -> r.getUserId().equals(currentUserId))
                    .map(PostReaction::getType)
                    .findFirst()
                    .orElse(null);
        }

        return PostResponseDTO.builder()
                .id(post.getId())
                .userId(post.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .title(post.getTitle())
                .content(post.getContent())
                .status(post.getStatus())
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .deleted(post.isDeleted())
                .deletedAt(post.getDeletedAt())
                .viewsCount(post.getViewsCount())
                .likesCount(post.getLikesCount())
                .commentsCount(post.getComments() != null ? post.getComments().size() : 0)
                .reactionCounts(counts)
                .currentUserReaction(myReaction)
                .imageUrl(post.getImageUrl())
                .build();
    }

    private UserDTO fallbackUser(UUID userId) {
        return UserDTO.builder()
                .id(userId)
                .username("Utilisateur inconnu")
                .email("")
                .role("USER")
                .build();
    }
}