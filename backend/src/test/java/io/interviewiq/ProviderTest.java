package io.interviewiq;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class ProviderTest {

  @Test
  void structuredOutputAndEvidenceGuard() throws Exception {
    Json json = new Json(new ObjectMapper());
    var response = new AtomicReference<String>();
    var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    server.createContext("/model", exchange -> {
      exchange.getRequestBody().readAllBytes();
      var body = json
        .write(
          Map.of(
            "choices",
            List.of(Map.of("message", Map.of("content", response.get())))
          )
        )
        .getBytes(java.nio.charset.StandardCharsets.UTF_8);
      exchange.sendResponseHeaders(200, body.length);
      try (var stream = exchange.getResponseBody()) {
        stream.write(body);
      }
    });
    server.start();
    try {
      var provider = new RemoteProvider(
        "test-only",
        "mock",
        "http://127.0.0.1:" + server.getAddress().getPort() + "/model",
        json
      );
      var setup = new Setup(
        "SQL developer",
        "Junior",
        "Technical",
        "Medium",
        1,
        "SQL",
        false,
        true
      );
      var p = new Practice();
      var service = new QuestionsService(provider);
      response.set(json.write(new Questions(service.retrieve(setup, null))));
      var q = service.generate(setup, null, p).get(0);
      assertEquals("AI", p.mode);
      var review = new Review(
        70,
        65,
        80,
        85,
        "A plan is only the first step",
        "Mentions plan",
        "No timings",
        "latency",
        "Compare latency",
        "Measure next",
        "read the plan"
      );
      response.set(json.write(new Reviews(List.of(review))));
      var evaluation = new Evaluation(provider, new Baseline());
      assertEquals(
        review,
        evaluation
          .grade(p, List.of(new Item(q, "I read the plan", null)))
          .get(0)
          .review()
      );
      var fallback = evaluation
        .grade(p, List.of(new Item(q, "Something else", null)))
        .get(0)
        .review();
      assertNull(fallback.technical());
      assertTrue(p.mode.contains("Demo"));
    } finally {
      server.stop(0);
    }
  }
}
