package com.forum.forumservice.dto;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * DTO de réponse enrichi pour un Comment.
 * Contient les infos du commentaire + le username de l'auteur + les replies.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommentResponseDTO {

    private UUID id;
    private UUID postId;
    private UUID userId;
    private String username;

    private String content;
    private Integer likesCount;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private UUID parentId;
    private List<CommentResponseDTO> replies;
}
