package com.forum.forumservice.controller;

import com.forum.forumservice.config.AuthHelper;
import com.forum.forumservice.dto.PostRequestDTO;
import com.forum.forumservice.dto.PostResponseDTO;
import com.forum.forumservice.dto.ReactionRequestDTO;
import com.forum.forumservice.entity.Post;
import com.forum.forumservice.enums.PostStatus;
import com.forum.forumservice.service.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/forum/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;
    private final AuthHelper authHelper;

    // ═══════════════════════════════════════════════════════════════════════
    //  ENDPOINTS PUBLICS (lecture)
    // ═══════════════════════════════════════════════════════════════════════

    // 🔥 GET ALL — enrichi avec username/email
    @GetMapping
    public ResponseEntity<List<PostResponseDTO>> getAllPosts() {
        return ResponseEntity.ok(postService.getAllPostsEnriched());
    }

    // 🔥 GET BY ID — enrichi
    @GetMapping("/{id}")
    public ResponseEntity<PostResponseDTO> getPostById(@PathVariable UUID id) {
        return ResponseEntity.ok(postService.getPostByIdEnriched(id));
    }

    // 🔥 GET POSTS BY USER — enrichi
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<PostResponseDTO>> getPostsByUser(@PathVariable UUID userId) {
        return ResponseEntity.ok(postService.getPostsByUserEnriched(userId));
    }

    // 🔥 PAGINATION — enrichi
    @GetMapping("/paginated")
    public ResponseEntity<Page<PostResponseDTO>> getPostsPaginated(
            @RequestParam int page,
            @RequestParam int size) {
        return ResponseEntity.ok(postService.getPostsPaginatedEnriched(page, size));
    }

    // 🔥 GET DELETED POSTS (admin only)
    @GetMapping("/deleted")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Post>> getDeletedPosts() {
        return ResponseEntity.ok(postService.getDeletedPosts());
    }

    // 🔥 GET ALL POSTS FOR ADMIN (Active ones, even PENDING)
    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<PostResponseDTO>> getAllPostsForAdmin() {
        return ResponseEntity.ok(postService.getAllPostsForAdmin());
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  ENDPOINTS AUTHENTIFIÉS (écriture) — userId extrait du JWT
    // ═══════════════════════════════════════════════════════════════════════

    // 🔥 CREATE — userId pris du JWT (plus de header X-User-Id)
    @PostMapping
    public ResponseEntity<Post> createPost(@Valid @RequestBody PostRequestDTO requestDTO) {
        UUID userId = authHelper.getCurrentUserId();

        Post post = new Post();
        post.setTitle(requestDTO.getTitle());
        post.setContent(requestDTO.getContent());
        post.setImageUrl(requestDTO.getImageUrl()); // 🔥 Ajout de l'image

        Post createdPost = postService.createPost(post, userId);
        return ResponseEntity.status(201).body(createdPost);
    }

    // 🔥 UPDATE — owner ou admin
    @PutMapping("/{id}")
    public ResponseEntity<Post> updatePost(
            @PathVariable UUID id,
            @Valid @RequestBody PostRequestDTO requestDTO) {

        UUID userId = authHelper.getCurrentUserId();
        boolean isAdmin = authHelper.isAdmin();

        Post post = new Post();
        post.setTitle(requestDTO.getTitle());
        post.setContent(requestDTO.getContent());
        post.setStatus(requestDTO.getStatus());
        post.setImageUrl(requestDTO.getImageUrl()); // 🔥 Mise à jour de l'image

        return ResponseEntity.ok(postService.updatePost(id, post, userId, isAdmin));
    }

    // 🔥 CHANGE STATUS (admin only)
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Post> changePostStatus(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body) {

        String newStatus = body.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        try {
            PostStatus status = PostStatus.valueOf(newStatus);
            Post updatedPost = postService.changePostStatus(id, status);
            return ResponseEntity.ok(updatedPost);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // 🔥 DELETE — owner ou admin
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePost(@PathVariable UUID id) {
        UUID userId = authHelper.getCurrentUserId();
        boolean isAdmin = authHelper.isAdmin();

        postService.deletePost(id, userId, isAdmin);
        return ResponseEntity.noContent().build();
    }

    // 🔥 REACT TO POST
    @PostMapping("/{id}/react")
    public ResponseEntity<PostResponseDTO> reactToPost(
            @PathVariable UUID id,
            @Valid @RequestBody ReactionRequestDTO requestDTO) {

        UUID userId = authHelper.getCurrentUserId();
        PostResponseDTO updatedPost = postService.reactToPost(id, requestDTO.getType(), userId);
        return ResponseEntity.ok(updatedPost);
    }
}