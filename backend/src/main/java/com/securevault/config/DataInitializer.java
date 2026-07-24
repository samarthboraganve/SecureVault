package com.securevault.config;

import com.securevault.entity.User;
import com.securevault.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.bootstrap-email}")
    private String bootstrapEmail;

    @Value("${app.admin.bootstrap-password}")
    private String bootstrapPassword;

    @Override
    public void run(String... args) {
        if (userRepository.countByRole(User.Role.ADMIN) == 0) {
            User admin = User.builder()
                    .name("Administrator")
                    .email(bootstrapEmail)
                    .password(passwordEncoder.encode(bootstrapPassword))
                    .role(User.Role.ADMIN)
                    .enabled(true)
                    .build();
            userRepository.save(admin);
            log.info("==============================================================");
            log.info(" Bootstrap admin account created: {}", bootstrapEmail);
            log.info(" Please log in and change this password immediately.");
            log.info("==============================================================");
        }
    }
}
