package io.interviewiq;

import java.util.*;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
class Baseline {

  Review assess(Item i) {
    String a = i
        .answer()
        .replaceAll("\n\nFollow-up: [^\n]*\nReply: ?", " ")
        .strip(),
      lower = a.toLowerCase(Locale.ROOT);
    if (a.isEmpty()) return null;
    var q = i.prompt();
    var missing = q
      .concepts()
      .stream()
      .filter(c -> !lower.contains(c.toLowerCase(Locale.ROOT)))
      .toList();
    int words = a.split("\\s+").length;
    int relevant = 100 - (100 * missing.size()) / q.concepts().size();
    boolean result = lower.matches(
      "(?s).*(result|improv|reduc|\\d|outcome|therefore).*"
    );
    boolean reason = lower.matches(
      "(?s).*(because|first|then| so | by |instead|after).*"
    );
    String quote = a.substring(0, Math.min(72, a.length()));
    String cue = missing.isEmpty() ? q.concepts().get(0) : missing.get(0);
    return new Review(
      null,
      Math.min(90, words * 3),
      relevant,
      (result ? 40 : 0) + (reason ? 40 : 0) + (words >= 12 ? 20 : 0),
      words +
        " words. " +
        (q.concepts().size() - missing.size()) +
        " of " +
        q.concepts().size() +
        " topic cues found. Length and transition words are rough signals only.",
      relevant > 0
        ? "Topic language detected for " + q.skill()
        : result
          ? "Possible outcome marker found."
          : "No clear supporting cue detected.",
      !reason
        ? "The reasoning link is unclear."
        : !result
          ? "An outcome is missing or implicit."
          : "Check whether each claim has evidence.",
      missing.isEmpty()
        ? "All cue words present. Verify meaning yourself."
        : String.join(", ", missing),
      "Build on “" +
        quote +
        "” → In [specific situation], I chose [action involving " +
        cue +
        "] because [reason]. I checked [evidence] and learned [outcome].",
      "Practise " +
        q.skill() +
        ". " +
        (!result
          ? "Close with a measurable result."
          : "Explain why you chose this approach over another."),
      quote
    );
  }
}

@Service
class Evaluation {

  final Provider provider;
  final Baseline baseline;

  Evaluation(Provider p, Baseline b) {
    provider = p;
    baseline = b;
  }

  List<Item> grade(Practice session, List<Item> items) {
    var answered = items
      .stream()
      .filter(i -> !i.answer().isBlank())
      .toList();
    if (session.mode.equals("AI") && !answered.isEmpty()) try {
      var reviews = provider
        .ask(
          "Evaluate each answer against its prompt in order. A Follow-up: line is interviewer speech. Only assess and quote the candidate text before it and after Reply:. Return {reviews:[{technical,communication,relevance,clarity,explanation,strength,weakness,missing,improved,next,quote}]}. First four fields integer 0-100, technical null for nontechnical or uncertain. Others concise strings. Quote an exact nonempty substring of the answer. Explain correctness and completeness. Give a stronger example without inventing personal facts.",
          answered,
          Reviews.class
        )
        .reviews();
      if (
        reviews.size() != answered.size()
      ) throw new IllegalArgumentException();
      var it = reviews.iterator();
      var result = new ArrayList<Item>();
      for (Item item : items) {
        if (item.answer().isBlank()) {
          result.add(item);
          continue;
        }
        var r = it.next();
        if (
          r.quote().isBlank() ||
          !item
            .answer()
            .replaceAll("\n\nFollow-up: [^\n]*\nReply: ?", " ")
            .contains(r.quote()) ||
          List.of(
            r.explanation(),
            r.strength(),
            r.weakness(),
            r.missing(),
            r.improved(),
            r.next()
          )
            .stream()
            .anyMatch(String::isBlank)
        ) throw new IllegalArgumentException();
        for (int n : List.of(
          r.communication(),
          r.relevance(),
          r.clarity(),
          r.technical() == null ? 0 : r.technical()
        ))
          if (n < 0 || n > 100) throw new IllegalArgumentException();
        result.add(new Item(item.prompt(), item.answer(), r));
      }
      return result;
    } catch (RuntimeException e) {
      session.mode = "AI questions · Demo feedback";
      LoggerFactory.getLogger(getClass()).warn("evaluation_fallback");
    }
    return items
      .stream()
      .map(i -> new Item(i.prompt(), i.answer(), baseline.assess(i)))
      .toList();
  }
}

@Service
class Analytics {

  Integer score(List<Item> items) {
    var avg = items
      .stream()
      .map(Item::review)
      .filter(Objects::nonNull)
      .mapToInt(Review::score)
      .average();
    return avg.isEmpty() ? null : (int) Math.round(avg.getAsDouble());
  }
}
