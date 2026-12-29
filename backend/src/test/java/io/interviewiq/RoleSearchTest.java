package io.interviewiq;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;

class RoleSearchTest {

  List<Guide> guides = List.of(
    new Guide("Engineering", "testing|junit", "", "", ""),
    new Guide("Product", "a/b testing", "", "", "")
  );

  @Test
  void preferSpecific() {
    assertEquals(
      Map.of("Product", "a/b testing"),
      RoleSearch.identify("A/B testing", guides)
    );
    assertEquals(
      2,
      RoleSearch.identify("A/B testing and testing", guides).size()
    );
  }

  @Test
  void exactWords() {
    assertTrue(RoleSearch.identify("protesting", guides).isEmpty());
  }
}
