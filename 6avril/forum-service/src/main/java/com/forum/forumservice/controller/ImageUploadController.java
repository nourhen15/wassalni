package com.forum.forumservice.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/forum/uploads")
@RequiredArgsConstructor
public class ImageUploadController {

    @Value("${upload.dir:./uploads}")
    private String uploadDir;

    /**
     * Upload une image pour un post de forum.
     * Retourne l'URL relative de l'image pour la stocker dans la DB.
     */
    @PostMapping("/image")
    public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file) {
        // Vérification du type du fichier
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Seules les images sont acceptées."));
        }

        // Limite la taille à 5 Mo
        if (file.getSize() > 5 * 1024 * 1024) {
            return ResponseEntity.badRequest().body(Map.of("error", "L'image ne doit pas dépasser 5 Mo."));
        }

        try {
            // Créer le dossier d'upload si inexistant
            Path uploadPath = Paths.get(uploadDir);
            Files.createDirectories(uploadPath);

            // Nom de fichier unique
            String originalName = file.getOriginalFilename();
            String extension = (originalName != null && originalName.contains("."))
                    ? originalName.substring(originalName.lastIndexOf("."))
                    : ".jpg";
            String fileName = UUID.randomUUID() + extension;

            // Sauvegarde sur disque
            Path filePath = uploadPath.resolve(fileName);
            Files.write(filePath, file.getBytes());

            // Retourne l'URL relative accessible via le serveur
            String fileUrl = "/api/forum/uploads/images/" + fileName;
            return ResponseEntity.ok(Map.of("url", fileUrl));

        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Erreur lors de l'upload : " + e.getMessage()));
        }
    }

    /**
     * Sert les images stockées sur disque.
     */
    @GetMapping("/images/{fileName}")
    public ResponseEntity<byte[]> serveImage(@PathVariable String fileName) {
        try {
            Path filePath = Paths.get(uploadDir).resolve(fileName).normalize();
            byte[] bytes = Files.readAllBytes(filePath);

            // Déterminer le content type
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) contentType = "application/octet-stream";

            return ResponseEntity.ok()
                    .header("Content-Type", contentType)
                    .header("Cache-Control", "public, max-age=86400")
                    .body(bytes);
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
