# JWT Authentication & Authorization Complete Guide

## Overview

This document covers the complete JWT implementation for your microservices architecture.

**Services:**
- `auth-service` (port 8081): Only service that issues JWTs
- `service-service` (port 8082): Validates JWT locally
- `provider-service` (port 8083): Validates JWT locally
- `api-gateway` (port 8080): Routes requests to services

---

## Architecture

### JWT Token Structure

```
Header: {
  "alg": "HS256",
  "typ": "JWT"
}

Payload: {
  "sub": "user@example.com",           // email (subject)
  "authId": 123,                        // user ID
  "role": "SERVICE_PROVIDER_INDIVIDUAL",// role name (without ROLE_ prefix)
  "iat": 1710000000,                    // issued at
  "exp": 1710086400                     // expires at (24 hours later)
}

Signature: HMAC-SHA256(base64UrlEncode(header) + "." + base64UrlEncode(payload), SECRET_KEY)
```

### Login Response Format

```json
{
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "issuedAt": "2026-06-07T09:00:00Z",
  "expiresAt": "2026-06-08T09:00:00Z",
  "user": {
    "authId": 123,
    "email": "admin@example.com",
    "fullName": "Nguyen Van A",
    "role": "ADMIN",
    "roleDisplay": "Quản lý hệ thống",
    "avatarUrl": "https://..."
  }
}
```

---

## Shared Secret Key Configuration

### Option 1: Environment Variables (Recommended for Production)

**Docker Compose:**
```yaml
services:
  auth-service:
    environment:
      JWT_SECRET: "your-secret-key-with-at-least-32-characters"
```

**Kubernetes Secret:**
```bash
kubectl create secret generic jwt-secret --from-literal=JWT_SECRET="your-secret-key"
```

**Spring Cloud Config:**
```yaml
# config-server/application.yml
jwt:
  secret: ${JWT_SECRET}
```

### Option 2: application.yaml (Development Only)

```yaml
jwt:
  secret: "ThisIsTheUltimateSecretKeyForJwtAuthentication2026!ThisisaSecurityKeyWith32Characters"
  expiration-ms: 86400000  # 24 hours
```

**Important:** All services MUST use the same SECRET_KEY for JWT verification.

---

## Auth Service: Login Implementation

### 1. JwtService (Shared, Inherited)

**Location:** `common-security` module

```java
public String generateToken(String email, Long authId, String role)
public Claims parseClaims(String token)
public boolean isTokenValid(String token)
public String extractEmail(String token)
public Long extractAuthId(String token)
public String extractRole(String token)
```

### 2. Auth Service Specific Implementation

**Location:** `auth-service/security/jwt/JwtService.java`

```java
@Component
public class JwtService extends SharedJwtService {
    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMillis) {
        super(secret, expirationMillis);
    }
}
```

### 3. Login Controller

```java
@PostMapping("/login")
public ResponseEntity<AuthResponseDTO> login(
        @RequestBody LoginUserRequestDTO request) {
    AuthResponseDTO response = authService.login(request);
    return ResponseEntity.ok(response);
}
```

### 4. AuthService.login() Method

```java
public AuthResponseDTO login(LoginUserRequestDTO request) {
    // 1. Find user by email
    AuthUser user = authUserRepository.findByEmail(request.getEmail())
            .orElseThrow(() -> new RuntimeException("Email không tồn tại"));

    // 2. Validate password
    if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
        throw new RuntimeException("Mật khẩu không đúng");
    }

    // 3. Update location if provided
    if (request.getLatitude() != null && request.getLongitude() != null) {
        // ... update user location
    }

    // 4. Generate JWT token
    String token = jwtService.generateToken(
            user.getEmail(),
            user.getAuthId(),
            user.getRole().getName());

    // 5. Build response
    Instant issuedAt = Instant.now();
    Instant expiresAt = issuedAt.plusSeconds(86400);

    return AuthResponseDTO.builder()
            .tokenType("Bearer")
            .accessToken(token)
            .issuedAt(issuedAt)
            .expiresAt(expiresAt)
            .user(UserInfoDTO.builder()
                    .authId(user.getAuthId())
                    .email(user.getEmail())
                    .fullName(user.getFullName())
                    .role(user.getRole().getName())
                    .roleDisplay(user.getRole().getDisplayName())
                    .avatarUrl(user.getAvatarUrl())
                    .build())
            .build();
}
```

---

## Downstream Services: JWT Validation

### 1. SecurityConfig

**Location:** `service-service/config/SecurityConfig.java`

```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtService);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/health").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/customer/**").hasRole("CUSTOMER")
                .requestMatchers("/api/provider/**")
                    .hasAnyRole("SERVICE_PROVIDER_INDIVIDUAL",
                               "SERVICE_PROVIDER_ORGANIZATION")
                .anyRequest().authenticated())
            .addFilterBefore(jwtAuthenticationFilter(),
                             UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
```

### 2. JwtAuthenticationFilter (Common Module)

```java
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        // Extract Authorization header
        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            // Parse JWT and extract claims
            String email = jwtService.extractEmail(token);
            Long authId = jwtService.extractAuthId(token);
            String role = jwtService.extractRole(token);

            // Create JWT principal
            JwtUser principal = new JwtUser(authId, email, role);

            // Create authorities (Spring prefixes with ROLE_)
            var authorities = List.of(
                    new SimpleGrantedAuthority("ROLE_" + role));

            // Create authentication
            var authentication = new UsernamePasswordAuthenticationToken(
                    principal, null, authorities);

            // Store in security context
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (Exception ex) {
            // Invalid token - continue without setting authentication
            // This allows public endpoints to remain accessible
        }

        filterChain.doFilter(request, response);
    }
}
```

---

## Using @PreAuthorize & Role-Based Authorization

### Method-Level Authorization

```java
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    /**
     * Only ADMIN role can access this endpoint
     */
    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAdminStats() {
        // ...
    }

    /**
     * Multiple roles can access this
     */
    @GetMapping("/reports")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<?> getReports() {
        // ...
    }

    /**
     * Complex condition
     */
    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN') && hasAuthority('WRITE')")
    public ResponseEntity<?> createUser(@RequestBody UserDTO user) {
        // ...
    }
}
```

```java
@RestController
@RequestMapping("/api/provider")
public class ProviderController {

    /**
     * Individual and Organization providers can access
     */
    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('SERVICE_PROVIDER_INDIVIDUAL', 'SERVICE_PROVIDER_ORGANIZATION')")
    public ResponseEntity<?> getProviderDashboard() {
        // ...
    }
}
```

### Authorization Annotations Comparison

| Annotation | Use Case | Example |
|-----------|----------|---------|
| `@PreAuthorize` | Before method execution | `@PreAuthorize("hasRole('ADMIN')")` |
| `@PostAuthorize` | After method execution | `@PostAuthorize("returnObject.owner == authentication.name")` |
| `@Secured` | Legacy, limited support | `@Secured("ROLE_ADMIN")` |
| `@RolesAllowed` | JSR-250 standard | `@RolesAllowed("ADMIN")` |

**Recommendation:** Use `@PreAuthorize` for new code (most flexible).

### Expression Reference

```java
// Role-based
hasRole('ADMIN')                    // Has ROLE_ADMIN
hasAnyRole('ADMIN', 'STAFF')        // Has one of the roles
hasAuthority('READ')                // Has specific authority

// Principal checks
authentication.getName()             // Get username/email
authentication.getPrincipal()        // Get JwtUser object
isAuthenticated()                    // Is user authenticated
permitAll()                          // Allow everyone
denyAll()                            // Deny everyone

// Complex expressions
hasRole('ADMIN') && #id == 123
hasRole('USER') || isAnonymous()
```

---

## Getting Current Authenticated User in Controller

### Option 1: From Authentication Object

```java
@GetMapping("/me")
public ResponseEntity<?> getCurrentUser(Authentication authentication) {
    if (authentication == null || !authentication.isAuthenticated()) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    JwtUser user = (JwtUser) authentication.getPrincipal();

    return ResponseEntity.ok(Map.of(
            "authId", user.authId(),
            "email", user.email(),
            "role", user.role()
    ));
}
```

### Option 2: From SecurityContextHolder

```java
@GetMapping("/profile")
public ResponseEntity<?> getProfile() {
    Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

    if (authentication == null || !authentication.isAuthenticated()) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    JwtUser user = (JwtUser) authentication.getPrincipal();

    return ResponseEntity.ok(user);
}
```

### Option 3: Spring's @AuthenticationPrincipal

```java
@GetMapping("/dashboard")
public ResponseEntity<?> getDashboard(@AuthenticationPrincipal JwtUser user) {
    if (user == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
    }

    return ResponseEntity.ok(Map.of(
            "authId", user.authId(),
            "email", user.email(),
            "role", user.role()
    ));
}
```

**Best Practice:** Use `@AuthenticationPrincipal` (cleanest code).

### Accessing User Data

```java
@GetMapping("/me")
public ResponseEntity<?> getCurrentUserInfo(@AuthenticationPrincipal JwtUser user) {
    return ResponseEntity.ok(Map.of(
            "authId", user.authId(),        // Long
            "email", user.email(),          // String
            "role", user.role()             // String
    ));
}
```

---

## Complete Request Flow

### 1. User Login

```
Frontend (React)
    ↓
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "password123",
  "latitude": 21.0285,
  "longitude": 105.8542
}
    ↓
API Gateway (8080)
    ↓
Auth Service (8081)
    ↓
Validate credentials
Generate JWT
Return AuthResponseDTO
    ↓
API Gateway
    ↓
Frontend (React)
Receives:
{
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "issuedAt": "2026-06-07T09:00:00Z",
  "expiresAt": "2026-06-08T09:00:00Z",
  "user": {...}
}
```

### 2. Store in localStorage

```javascript
const response = await login(email, password, location);

localStorage.setItem("accessToken", response.accessToken);
localStorage.setItem("tokenType", response.tokenType);
localStorage.setItem("user", JSON.stringify(response.user));
```

### 3. Subsequent Requests

```
Frontend (React)
    ↓
GET /api/customer/orders
Header: Authorization: Bearer eyJhbGci...
    ↓
API Gateway (8080)
    ↓
Routes to Service Service (8082)
    ↓
JwtAuthenticationFilter
  ├─ Extract token from header
  ├─ Verify JWT signature
  ├─ Parse claims (email, authId, role)
  ├─ Create JwtUser(authId, email, role)
  ├─ Create authorities from role
  └─ Store in SecurityContextHolder
    ↓
SecurityConfig evaluates authorization
  ├─ Is endpoint public? → Allow
  └─ Require role? → Check authorities → Allow/Deny
    ↓
Controller receives request
Gets user from @AuthenticationPrincipal JwtUser
    ↓
Service Service Response
    ↓
API Gateway
    ↓
Frontend
```

---

## Error Handling

### Invalid Token Response

If JWT is invalid/expired, JwtAuthenticationFilter doesn't set authentication.
Spring Security then rejects the request with:

```http
HTTP/1.1 403 Forbidden

or

HTTP/1.1 401 Unauthorized
```

### Custom Exception Handler (Optional)

```java
@RestControllerAdvice
public class SecurityExceptionHandler {

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                "error", "Access Denied",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(JwtException.class)
    public ResponseEntity<?> handleJwtException(JwtException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                "error", "Invalid Token",
                "message", ex.getMessage()
        ));
    }
}
```

---

## CORS Configuration

All services already have CORS configured via API Gateway.

**API Gateway (application.yaml):**
```yaml
spring:
  cloud:
    gateway:
      globalcors:
        cors-configurations:
          "[/**]":
            allowed-origins:
              - "http://localhost:5173"
            allowed-methods:
              - GET
              - POST
              - PUT
              - DELETE
              - OPTIONS
            allowed-headers:
              - "*"
            allow-credentials: true
```

---

## Best Practices

1. **Secret Key Management**
   - Use environment variables
   - Use different keys for different environments
   - Never commit secrets to Git

2. **Token Expiration**
   - Set reasonable expiration (e.g., 24 hours)
   - Implement refresh token for longer sessions
   - Monitor token usage patterns

3. **Security**
   - Always use HTTPS in production
   - Use secure, HttpOnly cookies for sensitive clients
   - Implement token rotation
   - Add token revocation mechanism

4. **Logging**
   - Log authentication attempts
   - Log authorization failures
   - Don't log sensitive data (passwords, full tokens)

5. **Testing**
   - Test with valid tokens
   - Test with invalid/expired tokens
   - Test with missing tokens
   - Test role-based access control

---

## Troubleshooting

### 403 Forbidden on Public Endpoints

**Problem:** Login endpoint returns 403

**Causes:**
1. JWT filter throwing exception → Set authentication to null
2. Endpoint not marked as permitAll()
3. Wrong CORS configuration

**Solution:**
- Check SecurityConfig has endpoint in permitAll()
- Check JwtAuthenticationFilter catches exceptions silently
- Verify CORS configuration

### 401 Unauthorized on Protected Endpoints

**Problem:** Valid JWT still returns 401

**Causes:**
1. JWT secret mismatch
2. Token expired
3. Role not found in authorities

**Solution:**
- Verify all services use same JWT_SECRET
- Check token expiration time
- Verify role is correctly parsed from JWT

### User Information Missing

**Problem:** @AuthenticationPrincipal JwtUser is null

**Causes:**
1. Request has no Authorization header
2. Token is invalid

**Solution:**
- Add Authorization header: `Bearer <token>`
- Test token validity
- Check filter chain order
