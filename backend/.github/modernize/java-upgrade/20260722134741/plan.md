# Upgrade Plan: SecureVault Backend (20260722134741)

- **Generated**: 2026-07-22 13:47:41
- **HEAD Branch**: N/A
- **HEAD Commit ID**: N/A

## Available Tools

**JDKs**
- JDK 17.0.18: C:\Users\Admin\.jdk\jdk-17.0.18\bin (current project JDK for baseline verification)
- JDK 21.0.10: C:\Users\Admin\.jdk\jdk-21.0.10(1)\bin (target Java runtime)
- JDK 25.0.2: C:\Program Files\Java\jdk-25.0.2\bin (extra installed JDK)

**Build Tools**
- Maven 3.9.15: C:\Users\Admin\.maven\maven-3.9.15\bin
- Maven 4.0.0-rc-5: C:\Users\Admin\.maven\apache-maven-4.0.0-rc-5\bin

## Guidelines

> Note: You can add any specific guidelines or constraints for the upgrade process here if needed, bullet points are preferred.

## Options

- Working branch: appmod/java-upgrade-20260722134741
- Run tests before and after the upgrade: true

## Upgrade Goals

- Upgrade Java runtime from 17 to 21

## Technology Stack

| Technology/Dependency | Current | Min Compatible | Why Incompatible |
| --------------------- | ------- | -------------- | ---------------- |
| Java | 17 | 21 | User requested latest LTS runtime upgrade |
| Spring Boot Parent | 3.2.0 | 3.2.0 | Compatible with Java 21; no framework upgrade required |
| maven-compiler-plugin | 3.11.0 | 3.11.0 | Compatible; current version is sufficient for Java 21 |
| Lombok | 1.18.32 | 1.18.32 | Compatible with Java 21 |
| JJWT | 0.12.3 | 0.12.3 | Compatible with Java 21 |
| Spring Boot Starter Test | managed by Spring Boot 3.2.0 | compatible | test tooling requires JDK 21 runtime for upgraded project |

## Derived Upgrades

- No additional framework version upgrade is required because Spring Boot 3.2.0 already supports Java 21.
- No Kotlin upgrade is required; the backend does not use Kotlin.
- Maven 3.9.15 is available and sufficient for Java 21.

## Impact Analysis

### Dependency Changes

| File | Dependency | Current | Action | Target | Reason |
|------|-----------|---------|--------|--------|--------|
| pom.xml | java.version | 17 | upgrade | 21 | User-requested Java runtime upgrade |
| pom.xml | spring-boot-starter-parent | 3.2.0 | verify | 3.2.0 | Already compatible with Java 21 |
| pom.xml | maven-compiler-plugin | 3.11.0 | verify | 3.11.0 | Plugin version is adequate for Java 21 |

### Source Code Changes

| File | Location | Current | Required Change | Reason |
|------|----------|---------|----------------|--------|
| N/A | N/A | N/A | None identified | No source-level Java 21 compatibility changes are required at this stage |

### Configuration Changes

| File | Property/Setting | Current | Required Change | Reason |
|------|------------------|---------|----------------|--------|
| pom.xml | `<java.version>` | 17 | 21 | Align build target with user-requested runtime |

### CI/CD Changes

| File | Location | Current | Required Change |
|------|----------|---------|----------------|
| N/A | N/A | N/A | None identified; no CI/CD files detected in backend module |

### Risks & Warnings

- **Possible JDK 21 runtime-only issues**: The project uses standard Spring Boot 3.2 and common libraries; JDK 21 compatibility is expected, but runtime differences in `java.security` or reflection can still appear. Mitigation: run full `mvn test` after update and inspect failures.
- **No Git repository**: The workspace is not under git, so changes will not be version-controlled automatically. Keep manual snapshots if needed.

## Upgrade Steps

- Step 1: Setup Environment
  - Rationale: Confirm the required JDKs and Maven installation are present before modifying the project.
  - Changes to Make: none.
  - Verification: `mvn -version` using Maven 3.9.15 and Java 21.0.10

- Step 2: Baseline Verification
  - Rationale: Establish current build and test status on Java 17 to compare after upgrade.
  - Changes to Make: none.
  - Verification: `mvn clean compile test-compile -q && mvn clean test -q` using Java 17.0.18

- Step 3: Upgrade Java Target to 21
  - Rationale: Apply the requested runtime update and keep the Spring Boot stack unchanged because it already supports Java 21.
  - Changes to Make: Update `<java.version>` in `pom.xml`.
  - Verification: `mvn clean test-compile -q` using Java 21.0.10

- Step 4: Final Validation and Full Test Run
  - Rationale: Confirm the upgraded project compiles and all tests pass on Java 21.
  - Changes to Make: Resolve any compatibility or test failures discovered after upgrade.
  - Verification: `mvn clean test -q` using Java 21.0.10
