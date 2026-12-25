package com.forum.forumservice.client;

import com.forum.forumservice.dto.UserDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

/**
 * Client Feign pour communiquer avec l'auth-service (user-service).
 * Utilise le service-discovery Eureka (lb://AUTH-SERVICE).
 * Appelle l'endpoint interne /internal/users/{id} qui n'est PAS exposé par la gateway.
 */
@FeignClient(
        name = "AUTH-SERVICE",
        fallback = UserClientFallback.class
)
public interface UserClient {

    @GetMapping("/internal/users/{id}")
    UserDTO getUserById(@PathVariable("id") UUID id);
}
