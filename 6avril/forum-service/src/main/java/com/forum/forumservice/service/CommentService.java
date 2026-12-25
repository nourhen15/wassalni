package com.forum.forumservice.service;

import com.forum.forumservice.client.UserClient;
import com.forum.forumservice.dto.CommentResponseDTO;
import com.forum.forumservice.dto.UserDTO;
import com.forum.forumservice.entity.Comment;
import com.forum.forumservice.entity.CommentReaction;
import com.forum.forumservice.entity.Post;
import com.forum.forumservice.enums.ReactionType;
import com.forum.forumservice.repository.CommentReactionRepository;
import com.forum.forumservice.repository.CommentRepository;
import com.forum.forumservice.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;
    private final CommentReactionRepository commentReactionRepository;
    private final UserClient userClient;

    // ═══════════════════════════════════════════════════════════════════════
    //  CRUD
    // ═══════════════════════════════════════════════════════════════════════

    // 🔥 CREATE COMMENT (post + optional parent)
    public Comment createComment(UUID postId, Comment comment, UUID parentId, UUID userId) {

        Post post = postRepository.findByIdAndDeletedFalse(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));

        comment.setPost(post);
        comment.setUserId(userId);
        comment.setCreatedAt(LocalDateTime.now());
        comment.setDeleted(false);

        // Gérer reply
        if (parentId != null) {
            Comment parent = commentRepository.findByIdAndDeletedFalse(parentId)
                    .orElseThrow(() -> new RuntimeException("Parent comment not found"));

            comment.setParent(parent);
        }

        return commentRepository.save(comment);
    }

    // 🔥 GET COMMENTS BY POST (ONLY MAIN COMMENTS) — enrichi
    public List<CommentResponseDTO> getCommentsByPostEnriched(UUID postId) {
        List<Comment> comments = commentRepository.findByPost_IdAndParentIsNullAndDeletedFalse(postId);

        // Collecter tous les userIds (comments + replies)
        Set<UUID> userIds = new HashSet<>();
        collectUserIds(comments, userIds);

        Map<UUID, UserDTO> userCache = fetchUsers(userIds);

        return comments.stream()
                .map(c -> mapToResponse(c, userCache))
                .collect(Collectors.toList());
    }

    // 🔥 UPDATE COMMENT (owner ou admin)
    public Comment updateComment(UUID id, Comment updated, UUID userId, boolean isAdmin) {
        Comment comment = commentRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        if (!comment.getUserId().equals(userId) && !isAdmin) {
            throw new RuntimeException("Forbidden: you are not the owner of this comment");
        }

        comment.setContent(updated.getContent());
        comment.setUpdatedAt(LocalDateTime.now());

        return commentRepository.save(comment);
    }

    // 🔥 DELETE COMMENT (owner ou admin) — soft delete
    public void deleteComment(UUID id, UUID userId, boolean isAdmin) {
        Comment comment = commentRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        if (!comment.getUserId().equals(userId) && !isAdmin) {
            throw new RuntimeException("Forbidden: you are not the owner of this comment");
        }

        comment.setDeleted(true);
        commentRepository.save(comment);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  REACTIONS
    // ═══════════════════════════════════════════════════════════════════════

    public Comment reactToComment(UUID commentId, ReactionType reactionType, UUID userId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found"));

        Optional<CommentReaction> existingReaction = commentReactionRepository.findByCommentIdAndUserId(commentId, userId);

        if (existingReaction.isPresent()) {
            CommentReaction reaction = existingReaction.get();
            if (reaction.getType().equals(reactionType)) {
                commentReactionRepository.delete(reaction);
            } else {
                reaction.setType(reactionType);
                commentReactionRepository.save(reaction);
            }
        } else {
            CommentReaction newReaction = CommentReaction.builder()
                    .commentId(commentId)
                    .userId(userId)
                    .type(reactionType)
                    .build();
            commentReactionRepository.save(newReaction);
        }

        comment.setLikesCount((int) commentReactionRepository.countByCommentId(commentId));
        return commentRepository.save(comment);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  ENRICHISSEMENT AVEC DONNÉES UTILISATEUR
    // ═══════════════════════════════════════════════════════════════════════

    /**
     * Collecte récursive des userIds (comments + replies)
     */
    private void collectUserIds(List<Comment> comments, Set<UUID> userIds) {
        for (Comment c : comments) {
            if (c.getUserId() != null) {
                userIds.add(c.getUserId());
            }
            if (c.getReplies() != null && !c.getReplies().isEmpty()) {
                collectUserIds(c.getReplies(), userIds);
            }
        }
    }

    /**
     * Fetch en batch tous les utilisateurs
     */
    private Map<UUID, UserDTO> fetchUsers(Set<UUID> userIds) {
        Map<UUID, UserDTO> cache = new HashMap<>();
        for (UUID uid : userIds) {
            try {
                cache.put(uid, userClient.getUserById(uid));
            } catch (Exception e) {
                cache.put(uid, fallbackUser(uid));
            }
        }
        return cache;
    }

    /**
     * Mapping récursif Comment -> CommentResponseDTO (inclut les replies)
     */
    private CommentResponseDTO mapToResponse(Comment comment, Map<UUID, UserDTO> userCache) {
        UserDTO user = userCache.getOrDefault(comment.getUserId(), fallbackUser(comment.getUserId()));

        List<CommentResponseDTO> repliesDTO = Collections.emptyList();
        if (comment.getReplies() != null && !comment.getReplies().isEmpty()) {
            repliesDTO = comment.getReplies().stream()
                    .map(r -> mapToResponse(r, userCache))
                    .collect(Collectors.toList());
        }

        return CommentResponseDTO.builder()
                .id(comment.getId())
                .postId(comment.getPost() != null ? comment.getPost().getId() : null)
                .userId(comment.getUserId())
                .username(user.getUsername())
                .content(comment.getContent())
                .likesCount(comment.getLikesCount())
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .parentId(comment.getParent() != null ? comment.getParent().getId() : null)
                .replies(repliesDTO)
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