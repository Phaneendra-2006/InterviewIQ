package io.interviewiq;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;

record Brief(
  @NotBlank @Size(max = 90) String role,
  @NotBlank @Size(max = 3000) String description
) {}

record Drill(
  @NotBlank @Size(max = 90) String role,
  @NotEmpty @Size(max = 6) List<@NotBlank @Size(max = 60) String> topics,
  boolean ai
) {}

record Guide(
  String topic,
  String aliases,
  String question,
  String cues,
  String guidance
) {}

record Finding(
  String topic,
  String matchedTerm,
  boolean covered,
  String example,
  String guidance
) {}

record Fit(boolean resume, List<Finding> findings) {}

@Service
class RoleSearch {

  final JdbcTemplate db;

  RoleSearch(JdbcTemplate db) {
    this.db = db;
  }

  // Claim longer phrases first. A separate mention elsewhere can still match.
  static Map<String, String> identify(String text, List<Guide> sources) {
    record Term(String topic, String word) {}
    List<Term> terms = new ArrayList<>();
    for (var guide : sources)
      for (String word : guide.aliases().split("\\|"))
        terms.add(new Term(guide.topic(), word));
    terms.sort(
      Comparator.comparingInt((Term t) -> t.word().length()).reversed()
    );
    BitSet used = new BitSet();
    Map<String, String> hits = new HashMap<>();
    for (var t : terms) {
      var m = Pattern.compile(
        "(?iu)(?<![\\p{L}\\p{N}])" +
          Pattern.quote(t.word()) +
          "(?![\\p{L}\\p{N}])"
      ).matcher(text);
      while (m.find()) {
        int next = used.nextSetBit(m.start());
        if (next >= 0 && next < m.end()) continue;
        used.set(m.start(), m.end());
        hits.putIfAbsent(t.topic(), t.word());
      }
    }
    return hits;
  }

  static final org.springframework.jdbc.core.RowMapper<Guide> MAP = (r, i) ->
    new Guide(
      r.getString("topic"),
      r.getString("aliases"),
      r.getString("question"),
      r.getString("cues"),
      r.getString("guidance")
    );

  List<Guide> candidates(String text) {
    // Parse fixed search syntax on the server. User text is a bound parameter.
    return db.query(
      """
      with query as (
       select to_tsquery('simple',string_agg(quote_literal(word),' | ')) q
       from unnest(tsvector_to_array(to_tsvector('simple',?))) as words(word)
      )
      select rubric.* from rubric, query where search_vector @@ q
      order by ts_rank(search_vector,q) desc, topic
      """,
      MAP,
      text
    );
  }

  Guide guide(String topic) {
    return db
      .query("select * from rubric where topic=?", MAP, topic)
      .stream()
      .findFirst()
      .orElseThrow(() -> Errors.fail(422, "Unknown rubric topic"));
  }

  Fit analyze(Brief input, Resume resume) {
    String text = input.description().replaceAll("\\s+", " ");
    String evidence = "";
    if (resume != null) {
      var f = resume.fields();
      evidence = String.join(
        " ",
        f.skills(),
        f.education(),
        f.experience(),
        f.certifications(),
        f.projects()
      ).replaceAll("\\s+", " ");
    }
    List<Finding> out = new ArrayList<>();
    var sources = candidates(text);
    var requirements = identify(text, sources);
    var verified = identify(evidence, candidates(evidence));
    for (var g : sources) {
      String term = requirements.get(g.topic());
      if (term != null) out.add(
        new Finding(
          g.topic(),
          term,
          verified.containsKey(g.topic()),
          g.question(),
          g.guidance()
        )
      );
    }
    return new Fit(resume != null, out);
  }
}

@RestController
@RequestMapping("/api")
class RoleLab {

  final Interviews service;
  final RoleSearch search;

  RoleLab(Interviews i, RoleSearch s) {
    service = i;
    search = s;
  }

  @GetMapping("/topics")
  List<Guide> topics(){return search.db.query("select * from rubric order by topic",RoleSearch.MAP);}

  @PostMapping("/role-fit")
  Fit fit(Principal p, @RequestBody @Valid Brief b) {
    return search.analyze(b, service.resumes.get(UUID.fromString(p.getName())));
  }

  Session create(
    UUID uid,
    String role,
    List<Prompt> prompts,
    UUID previous,
    boolean ai,
    List<Guide> guides
  ) {
    Practice s = new Practice();
    s.id = UUID.randomUUID();
    s.role = role;
    s.owner = uid;
    s.previousId = previous;
    s.mode = "Demo";
    s.created = Instant.now();
    if (previous == null && ai) {
      var config = new Setup(
        role,
        "Junior",
        "Technical",
        "Medium",
        prompts.size(),
        "Targeted practice",
        false,
        true
      );
      prompts = service.generator.adapt(config, null, s, prompts, guides);
    } else if (ai) s.mode = "AI";
    s.items = service.json.write(
      prompts
        .stream()
        .map(q -> new Item(q, "", null))
        .toList()
    );
    return service.view(service.db.save(s));
  }

  @PostMapping("/drills")
  Session start(Principal p, @RequestBody @Valid Drill input) {
    var guides = input.topics().stream().distinct().map(search::guide).toList();
    var questions = guides
      .stream()
      .map(g ->
        new Prompt(
          g.question(),
          "Technical",
          "Medium",
          g.topic(),
          List.of(g.cues().split("\\|"))
        )
      )
      .toList();
    return create(
      UUID.fromString(p.getName()),
      input.role(),
      questions,
      null,
      input.ai(),
      guides
    );
  }

  @PostMapping("/sessions/{id}/retry")
  Session retry(Principal p, @PathVariable UUID id) {
    var uid = UUID.fromString(p.getName());
    var prior = service.view(service.owned(uid, id));
    if (prior.finished() == null) throw Errors.fail(
      409,
      "Finish the original round first"
    );
    return create(
      uid,
      prior.role(),
      prior.items().stream().map(Item::prompt).toList(),
      id,
      prior.mode().equals("AI"),
      List.of()
    );
  }
}

