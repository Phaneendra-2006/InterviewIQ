package io.interviewiq;

import com.auth0.jwt.*;
import com.auth0.jwt.algorithms.Algorithm;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.*;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;

@SpringBootApplication(
  exclude = org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class
)
public class App {

  public static void main(String[] args) {
    SpringApplication.run(App.class, args);
  }

  @Bean
  SecurityFilterChain security(HttpSecurity http, Auth auth) throws Exception {
    return http
      .csrf(c -> c.disable())
      .sessionManagement(c ->
        c.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
      )
      .exceptionHandling(c ->
        c.authenticationEntryPoint((r, s, e) -> s.sendError(401))
      )
      .authorizeHttpRequests(c ->
        c
          .requestMatchers(
            "/", "/index.html", "/assets/**", "/login", "/register", "/demo", "/dashboard", "/resume", "/lab", "/setup", "/written", "/topics", "/session/*", "/analytics", "/history",
              "/api/login",
            "/api/register",
            "/actuator/health",
            "/swagger-ui/**",
            "/swagger-ui.html",
            "/v3/api-docs/**",
            "/error"
          )
          .permitAll()
          .anyRequest()
          .authenticated()
      )
      .addFilterBefore(
        new OncePerRequestFilter() {
          protected void doFilterInternal(
            HttpServletRequest req,
            HttpServletResponse res,
            FilterChain chain
          ) throws IOException, ServletException {
            String token = req.getHeader("Authorization");
            if (token != null && token.startsWith("Bearer ")) {
              try {
                var jwt = JWT.require(auth.key)
                  .withIssuer("iq")
                  .build()
                  .verify(token.substring(7));
                var a = auth.repo
                  .findById(UUID.fromString(jwt.getSubject()))
                  .orElseThrow();
                if (
                  jwt.getClaim("epoch").asLong() == a.epoch
                ) SecurityContextHolder.getContext().setAuthentication(
                  new UsernamePasswordAuthenticationToken(a.id, null, List.of())
                );
              } catch (
                com.auth0.jwt.exceptions.JWTVerificationException
                | NoSuchElementException
                | IllegalArgumentException ignored
              ) {}
            }
            chain.doFilter(req, res);
          }
        },
        UsernamePasswordAuthenticationFilter.class
      )
      .build();
  }
}

record Login(
  @Email @NotBlank @Size(max = 250) String email,
  @NotBlank @Size(max = 72) String password,
  @Size(max = 50) String name
) {}

record Token(String token, String name) {}

@Service
class Auth {

  final Accounts repo;
  final Algorithm key;
  final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

  Auth(Accounts repo, @Value("${app.secret}") String secret) {
    if (secret.length() < 32) throw new IllegalStateException(
      "Set a random JWT_SECRET of at least 32 characters"
    );
    this.repo = repo;
    key = Algorithm.HMAC256(secret);
  }

  Token access(Login l, boolean create) {
    var email = l.email().trim().toLowerCase(Locale.ROOT);
    if (
      l.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72
    ) throw Errors.fail(400, "Password exceeds 72 bytes");
    Account a;
    if (create) {
      if (
        l.name() == null ||
        l.name().isBlank() ||
        !l.password().matches("(?s)(?=.*[a-zA-Z])(?=.*[0-9]).{10,}")
      ) throw Errors.fail(
        400,
        "Enter a name and at least 10 characters with letters and numbers"
      );
      if (repo.findByEmail(email).isPresent()) throw Errors.fail(
        409,
        "Email already registered"
      );
      a = new Account();
      a.id = UUID.randomUUID();
      a.email = email;
      a.name = l.name().strip();
      a.hash = bcrypt.encode(l.password());
      repo.save(a);
    } else {
      a = repo
        .findByEmail(email)
        .orElseThrow(() -> Errors.fail(401, "Check your email and password"));
      if (!bcrypt.matches(l.password(), a.hash)) throw Errors.fail(
        401,
        "Check your email and password"
      );
    }
    return new Token(
      JWT.create()
        .withIssuer("iq")
        .withSubject(a.id.toString())
        .withClaim("epoch", a.epoch)
        .withExpiresAt(Instant.now().plusSeconds(14400))
        .sign(key),
      a.name
    );
  }
}

@RestController
@RequestMapping("/api")
class AuthController {

  final Auth auth;

  AuthController(Auth auth) {
    this.auth = auth;
  }

  @PostMapping("/login")
  Token login(@Valid @RequestBody Login l) {
    return auth.access(l, false);
  }

  @PostMapping("/register")
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  Token register(@Valid @RequestBody Login l) {
    return auth.access(l, true);
  }

  @PostMapping("/logout")
  void logout(java.security.Principal p) {
    var a = auth.repo.findById(UUID.fromString(p.getName())).orElseThrow();
    a.epoch++;
    auth.repo.save(a);
  }
}

@RestControllerAdvice
class Errors {

  static ResponseStatusException fail(int code, String msg) {
    return new ResponseStatusException(
      org.springframework.http.HttpStatus.valueOf(code),
      msg
    );
  }

  @ExceptionHandler(ResponseStatusException.class)
  ResponseEntity<?> error(ResponseStatusException e) {
    return ResponseEntity.status(e.getStatusCode()).body(
      Map.of("message", e.getReason())
    );
  }

  @ExceptionHandler({
    org.springframework.dao.DataIntegrityViolationException.class,
    org.springframework.dao.OptimisticLockingFailureException.class,
  })
  ResponseEntity<?> conflict() {
    return ResponseEntity.status(409).body(
      Map.of("message", "Data changed. Refresh and try again.")
    );
  }

  @ExceptionHandler(
    org.springframework.web.multipart.MaxUploadSizeExceededException.class
  )
  ResponseEntity<?> size() {
    return ResponseEntity.status(413).body(
      Map.of("message", "PDF must be under 5 MB")
    );
  }
}

