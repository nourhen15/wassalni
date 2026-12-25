package com.forum.forumservice.client;

import com.forum.forumservice.dto.UserDTO;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Fallback de résilience : si l'auth-service est indisponible,
 * on retourne un utilisateur "inconnu" plutôt que de faire échouer
 * toute la requête forum.
 */
@Component
public class UserClientFallback implements UserClient {

    @Override
    public UserDTO getUserById(UUID id) {
        return UserDTO.builder()
                .id(id)
                .username("Utilisateur inconnu")
                .email("")
                .role("USER")
                .build();
    }
}
