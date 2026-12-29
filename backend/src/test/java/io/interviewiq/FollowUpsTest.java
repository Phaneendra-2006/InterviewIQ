package io.interviewiq;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;

class FollowUpsTest {

  Prompt p = new Prompt(
    "Explain indexing",
    "Technical",
    "Medium",
    "SQL",
    List.of("index")
  );

  @Test
  void respondsToContent() {
    var f = new FollowUps(null);
    assertTrue(
      f.ask("Demo", "DBA", p, "It dropped by 25%").question().contains("25%")
    );
    assertTrue(
      f.ask("Demo", "DBA", p, "I created an index").question().contains("index")
    );
    assertTrue(
      f.ask("Demo", "DBA", p, "We optimized").question().contains("personally")
    );
  }

  @Test
  void modelProbe() {
    var f = new FollowUps(
      new Provider() {
        public boolean enabled() {
          return true;
        }

        public <T> T ask(String task, Object data, Class<T> type) {
          return type.cast(new Probe("What was the effect on writes?", null));
        }
      }
    );
    assertEquals("AI", f.ask("AI", "DBA", p, "I added an index").source());
  }
}
