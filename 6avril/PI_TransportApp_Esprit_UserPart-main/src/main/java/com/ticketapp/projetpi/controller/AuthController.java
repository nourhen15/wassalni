package com.ticketapp.projetpi.controller;

import com.ticketapp.projetpi.dto.*;
import com.ticketapp.projetpi.exception.InvalidCredentialsException;
import com.ticketapp.projetpi.service.AuthService;
import com.ticketapp.projetpi.service.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(AuthService authService, JwtService jwtService) {
        this.authService = authService;
        this.jwtService = jwtService;
    }

    // --- MODIFICATION ICI ---
    // Suppression de 'consumes = MediaType.MULTIPART_FORM_DATA_VALUE'
    // Utilisation de @RequestBody au lieu de @RequestPart
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @RequestBody @Valid RegisterRequest request) {

        // On passe 'null' pour le fichier, car l'interface n'envoie que du JSON pour l'instant
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request, null));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/validate")
    public ResponseEntity<Map<String, Object>> validate(@RequestHeader("Authorization") String header) {
        String token = header.replace("Bearer ", "");

        if (!jwtService.isTokenValid(token)) {
            throw new InvalidCredentialsException();
        }

        UUID userId = jwtService.extractUserId(token);
        String email = jwtService.extractEmail(token);
        String role  = jwtService.extractRole(token);

        return ResponseEntity.ok(Map.of(
                "valid",  true,
                "userId", userId,
                "email",  email,
                "role",   role
        ));
    }
}