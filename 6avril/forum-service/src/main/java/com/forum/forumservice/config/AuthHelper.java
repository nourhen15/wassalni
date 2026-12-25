package com.forum.forumservice.config;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Helper pour extraire les informations utilisateur du SecurityContext.
 * Utilisé dans les controllers pour récupérer le userId et le rôle
 * directement depuis le JWT validé, sans dépendre du header X-User-Id.
 */
@Component
public class AuthHelper {

    /**
     * Récupère le userId (UUID) depuis le JWT dans le SecurityContext.
     * Le subject du JWT est l'UUID de l'utilisateur.
     */
    public UUID getCurrentUserId() {
        Jwt jwt = getCurrentJwt();
        return UUID.fromString(jwt.getSubject());
    }

    /**
     * Récupère le userId (UUID) s'il existe, sinon retourne null (requêtes publiques).
     */
    public UUID getCurrentUserIdOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Jwt)) {
            return null;
        }
        return UUID.fromString(((Jwt) auth.getPrincipal()).getSubject());
    }

    /**
     * Récupère le rôle de l'utilisateur depuis le JWT.
     */
    public String getCurrentRole() {
        Jwt jwt = getCurrentJwt();
        String role = jwt.getClaimAsString("role");
        return role != null ? role : "USER";
    }

    /**
     * Vérifie si l'utilisateur courant est admin.
     */
    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(getCurrentRole());
    }

    /**
     * Vérifie si l'utilisateur courant est le propriétaire de la ressource
     * OU s'il est admin (logique commune de modération).
     */
    public boolean isOwnerOrAdmin(UUID resourceOwnerId) {
        return getCurrentUserId().equals(resourceOwnerId) || isAdmin();
    }

    private Jwt getCurrentJwt() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Jwt)) {
            throw new RuntimeException("No JWT found in SecurityContext — user not authenticated");
        }
        return (Jwt) auth.getPrincipal();
    }
}
