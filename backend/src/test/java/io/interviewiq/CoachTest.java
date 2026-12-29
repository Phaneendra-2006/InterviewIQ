package io.interviewiq;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;

class CoachTest {

  Provider offline = new Provider() {
    public boolean enabled() {
      return true;
    }

    public <T> T ask(String task, Object data, Class<T> type) {
      throw new IllegalStateException();
    }
  };

  @Test
  void fallback() {
    Practice p = new Practice();
    var list = new QuestionsService(offline).generate(
      new Setup(
        "Database analyst",
        "Junior",
        "Technical",
        "Medium",
        6,
        "SQL",
        false,
        true
      ),
      null,
      p
    );
    assertEquals("Demo fallback", p.mode);
    assertEquals("SQL", list.get(0).skill());
    assertEquals(6, list.stream().map(Prompt::question).distinct().count());
    p.mode = "AI";
    var out = new Evaluation(offline, new Baseline()).grade(
      p,
      List.of(new Item(list.get(0), "I read the plan", null))
    );
    assertNull(out.get(0).review().technical());
    assertTrue(p.mode.contains("Demo"));
  }

  @Test
  void abstains() {
    assertNull(new Baseline().assess(new Item(null, "  ", null)));
    assertNull(new Analytics().score(List.of(new Item(null, "", null))));
  }

  @Test
  void extraction() {
    var f = new Analyzer().analyze(
      "JavaScript SQL\nEducation\nBSc\nProjects\nABC"
    );
    assertEquals("JavaScript, SQL", f.skills());
    assertEquals("ABC", f.projects().strip());
  }
}
