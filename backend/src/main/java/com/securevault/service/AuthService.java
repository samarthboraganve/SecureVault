package com.securevault.service;

import com.securevault.dto.AuthResponse;
import com.securevault.dto.LoginRequest;
import com.securevault.dto.RefreshTokenRequest;
import com.securevault.dto.RegisterRequest;
import com.securevault.entity.RefreshToken;
import com.securevault.entity.User;
import com.securevault.repository.UserRepository;
import com.securevault.security.JwtTokenProvider;
import com.securevault.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;
    private final RefreshTokenService refreshTokenService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already registered: " + request.getEmail());
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(User.Role.USER)
                .enabled(true)
                .build();

        user = userRepository.save(user);
        log.info("New user registered: {}", user.getEmail());

        return issueTokens(user, "Registration successful");
    }

    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        log.info("User logged in: {}", principal.getUsername());

        return issueTokens(principal.getUser(), "Login successful");
    }

    @Transactional
    public AuthResponse refresh(RefreshTokenRequest request) {
        RefreshToken rotated = refreshTokenService.verifyAndRotate(request.getRefreshToken());
        User user = rotated.getUser();
        UserPrincipal principal = new UserPrincipal(user);
        String accessToken = jwtTokenProvider.generateToken(principal);

        return AuthResponse.builder()
                .token(accessToken)
                .refreshToken(rotated.getToken())
                .email(user.getEmail())
                .name(user.getName())
                .userId(user.getId())
                .role(user.getRole().name())
                .message("Token refreshed")
                .build();
    }

    @Transactional
    public void logout(RefreshTokenRequest request) {
        refreshTokenService.revoke(request.getRefreshToken());
    }

    private AuthResponse issueTokens(User user, String message) {
        UserPrincipal principal = new UserPrincipal(user);
        String accessToken = jwtTokenProvider.generateToken(principal);
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);

        return AuthResponse.builder()
                .token(accessToken)
                .refreshToken(refreshToken.getToken())
                .email(user.getEmail())
                .name(user.getName())
                .userId(user.getId())
                .role(user.getRole().name())
                .message(message)
                .build();
    }
}
