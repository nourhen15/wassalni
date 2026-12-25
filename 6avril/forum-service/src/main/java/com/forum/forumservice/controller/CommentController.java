package com.forum.forumservice.controller;

import com.forum.forumservice.config.AuthHelper;
import com.forum.forumservice.dto.CommentRequestDTO;
import com.forum.forumservice.dto.CommentResponseDTO;
import com.forum.forumservice.dto.ReactionRequestDTO;
import com.forum.forumservice.entity.Comment;
import com.forum.forumservice.service.CommentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/forum/comments")
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;
    private final AuthHelper authHelper;

    // ═══════════════════════════════════════════════════════════════════════
    //  ENDPOINT PUBLIC (lecture)
    // ═══════════════════════════════════════════════════════════════════════

    // 🔥 GET COMMENTS BY POST — enrichi avec username
    @GetMapping("/post/{postId}")
    public ResponseEntity<List<CommentResponseDTO>> getCommentsByPost(@PathVariable UUID postId) {
        return ResponseEntity.ok(commentService.getCommentsByPostEnriched(postId));
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  ENDPOINTS AUTHENTIFIÉS (écriture)
    // ═══════════════════════════════════════════════════════════════════════

    // 🔥 CREATE COMMENT — userId extrait du JWT
    @PostMapping
    public ResponseEntity<Comment> createComment(
            @RequestParam UUID postId,
            @RequestParam(required = false) UUID parentId,
            @Valid @RequestBody CommentRequestDTO requestDTO) {

        UUID userId = authHelper.getCurrentUserId();

        Comment comment = new Comment();
        comment.setContent(requestDTO.getContent());

        Comment created = commentService.createComment(postId, comment, parentId, userId);
        return ResponseEntity.status(201).body(created);
    }

    // 🔥 UPDATE COMMENT — owner ou admin
    @PutMapping("/{id}")
    public ResponseEntity<Comment> updateComment(
            @PathVariable UUID id,
            @Valid @RequestBody CommentRequestDTO requestDTO) {

        UUID userId = authHelper.getCurrentUserId();
        boolean isAdmin = authHelper.isAdmin();

        Comment comment = new Comment();
        comment.setContent(requestDTO.getContent());

        Comment updated = commentService.updateComment(id, comment, userId, isAdmin);
        return ResponseEntity.ok(updated);
    }

    // 🔥 DELETE COMMENT — owner ou admin
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteComment(@PathVariable UUID id) {
        UUID userId = authHelper.getCurrentUserId();
        boolean isAdmin = authHelper.isAdmin();

        commentService.deleteComment(id, userId, isAdmin);
        return ResponseEntity.noContent().build();
    }

    // 🔥 REACT TO COMMENT
    @PostMapping("/{id}/react")
    public ResponseEntity<Comment> reactToComment(
            @PathVariable UUID id,
            @Valid @RequestBody ReactionRequestDTO requestDTO) {

        UUID userId = authHelper.getCurrentUserId();
        Comment updatedComment = commentService.reactToComment(id, requestDTO.getType(), userId);
        return ResponseEntity.ok(updatedComment);
    }
}