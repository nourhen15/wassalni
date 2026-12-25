package com.forum.forumservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.forum.forumservice.enums.PostStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.Where;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "posts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Post {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    @NotBlank
    private String title;

    @Column(length = 2000)
    @NotBlank
    private String content;

    @Enumerated(EnumType.STRING)
    private PostStatus status;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @Builder.Default
    private boolean deleted = false;

    private LocalDateTime deletedAt;

    @Builder.Default
    private Integer viewsCount = 0;

    @Builder.Default
    private Integer likesCount = 0;

    // 🔥 IMAGE ATTACHÉE AU POST (URL relative stockée)
    @Column(length = 512)
    private String imageUrl;

    // 🔥 RELATION AVEC COMMENT (cachée du JSON)
    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore // ✅ IMPORTANT
    private List<Comment> comments;
}