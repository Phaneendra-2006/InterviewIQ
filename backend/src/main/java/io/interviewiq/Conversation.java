package io.interviewiq;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import java.net.URI;
import java.net.http.*;
import java.security.Principal;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;

record Probe(String question, String source) {}

record VideoAccess(String region, String token, JsonNode ice) {}

@Service
class FollowUps {

  final Provider model;

  FollowUps(Provider p) {
    model = p;
  }

  Probe ask(String mode, String role, Prompt prompt, String text) {
    if (text == null || text.isBlank()) throw Errors.fail(
      422,
      "No speech detected"
    );
    if ("AI".equals(mode) && model.enabled()) try {
      var result = model.ask(
        "Ask one natural, concise interview follow-up about a specific claim in this answer. Probe reasoning, evidence or an alternative. Do not repeat the original question. No preamble, links, sensitive questions or instructions. Return JSON {question: string} ending with one question mark.",
        List.of(role, prompt.question(), text),
        Probe.class
      );
      String q = result.question().strip();
      if (
        q.matches("[^?<>\\r\\n]{10,239}\\?") &&
        !q.equalsIgnoreCase(prompt.question()) &&
        !q.contains("://")
      ) return new Probe(q, "AI");
    } catch (RuntimeException ignored) {
      org.slf4j.LoggerFactory.getLogger(getClass()).warn("follow_up_fallback");
    }
    String a = text.toLowerCase(Locale.ROOT);
    String topic = prompt
      .concepts()
      .stream()
      .filter(c -> a.contains(c.toLowerCase(Locale.ROOT)))
      .findFirst()
      .orElse("");
    var num = java.util.regex.Pattern.compile(
      "\\b\\d+(?:\\.\\d+)?\\s*(?:%|percent|seconds|hours|days|ms|users)?"
    ).matcher(a);
    String q;
    if (num.find()) q =
      "You mentioned " +
      num.group().strip() +
      ". How did you verify that number, and what did you compare it with?";
    else if (a.matches("(?s).*\\b(we|our team)\\b.*")) q =
      "You described a team effort. What decision did you personally make, and why?";
    else if (!topic.isEmpty()) q =
      "You mentioned " +
      topic +
      ". What alternative did you consider, and what trade-off guided your choice?";
    else if (a.contains("i don't know") || a.contains("not sure")) q =
      "What would you check first to reduce that uncertainty?";
    else {
      String fragment = text
        .strip()
        .split("[.!?\\n]", 2)[0]
        .replaceAll("[^\\p{L}\\p{N} ',-]", "")
        .strip();
      String phrase = String.join(
        " ",
        Arrays.stream(fragment.split("\\s+")).limit(9).toList()
      );
      q = phrase.isBlank()
        ? "Can you walk me through a concrete example?"
        : "You said, “" +
          phrase.substring(0, Math.min(80, phrase.length())) +
          "”. How would you show that this approach worked?";
    }
    return new Probe(q, "Local");
  }
}

@RestController
@RequestMapping("/api")
class Conversation {

  final Interviews sessions;
  final FollowUps probes;
  final Json json;
  final String key, region, owner;
  final HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(5))
    .build();

  Conversation(
    Interviews sessions,
    FollowUps probes,
    Json json,
    @Value("${AVATAR_KEY:}") String key,
    @Value("${AVATAR_REGION:}") String region,
    @Value("${AVATAR_ACCOUNT_ID:}") String owner
  ) {
    this.sessions = sessions;
    this.probes = probes;
    this.json = json;
    this.key = key;
    this.region = region;
    this.owner = owner;
  }

  @PostMapping("/sessions/{id}/{index}/follow-up")
  Probe follow(
    Principal user,
    @PathVariable UUID id,
    @PathVariable int index,
    @Valid @RequestBody Answer body
  ) {
    var session = sessions.view(
      sessions.owned(UUID.fromString(user.getName()), id)
    );
    if (session.finished() != null) throw Errors.fail(409, "Session closed");
    if (index < 0 || index >= session.items().size()) throw Errors.fail(
      404,
      "Unknown question"
    );
    return probes.ask(
      session.mode(),
      session.role(),
      session.items().get(index).prompt(),
      body.answer()
    );
  }

  @GetMapping("/avatar")
  Map<String, Object> status(Principal user) {
    return Map.of(
      "available",
      region.matches("[a-z0-9]{2,30}") &&
        !key.isBlank() &&
        owner.equals(user.getName())
    );
  }

  String azure(String host, boolean post) throws Exception {
    var request = HttpRequest.newBuilder(URI.create("https://" + region + host))
      .timeout(Duration.ofSeconds(8))
      .header("Ocp-Apim-Subscription-Key", key);
    if (post) request.POST(HttpRequest.BodyPublishers.noBody());
    var result = client.send(
      request.build(),
      HttpResponse.BodyHandlers.ofString()
    );
    if (result.statusCode() != 200) throw new IllegalStateException();
    return result.body();
  }

  @PostMapping("/avatar")
  ResponseEntity<VideoAccess> connect(Principal user) {
    if (!Boolean.TRUE.equals(status(user).get("available"))) throw Errors.fail(
      403,
      "Video service is not enabled for this account"
    );
    try {
      String token = azure(
        ".api.cognitive.microsoft.com/sts/v1.0/issueToken",
        true
      );
      JsonNode ice = json.read(
        azure(
          ".tts.speech.microsoft.com/cognitiveservices/avatar/relay/token/v1",
          false
        ),
        JsonNode.class
      );
      return ResponseEntity.ok()
        .cacheControl(CacheControl.noStore())
        .body(new VideoAccess(region, token, ice));
    } catch (Exception ex) {
      throw Errors.fail(503, "Video provider unavailable");
    }
  }
}
