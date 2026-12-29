package io.interviewiq;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.Instant;
import java.util.*;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

record Answer(@NotNull @Size(max = 2500) String answer) {}

record Session(
  UUID id,
  String role,
  String mode,
  Instant created,
  Instant finished,
  Integer score,
  UUID previousId,
  List<Item> items
) {}

record Home(boolean ai, boolean resume, List<Session> sessions) {}

@Service
class Interviews {

  final Practices db;
  final Json json;
  final ResumeService resumes;
  final Evaluation evaluation;
  final Analytics analytics;
  final QuestionsService generator;

  Interviews(
    Practices d,
    Json j,
    ResumeService r,
    Evaluation e,
    Analytics a,
    QuestionsService g
  ) {
    db = d;
    json = j;
    resumes = r;
    evaluation = e;
    analytics = a;
    generator = g;
  }

  Session view(Practice p) {
    return new Session(
      p.id,
      p.role,
      p.mode,
      p.created,
      p.finished,
      p.score,
      p.previousId,
      Arrays.asList(json.read(p.items, Item[].class))
    );
  }

  Practice owned(UUID uid, UUID id) {
    return db
      .findByIdAndOwner(id, uid)
      .orElseThrow(() -> Errors.fail(404, "Session unavailable"));
  }

  Session start(UUID uid, Setup s) {
    var profile = s.resume() ? resumes.get(uid) : null;
    if (s.resume() && profile == null) throw Errors.fail(
      422,
      "Upload your resume first"
    );
    var p = new Practice();
    p.owner = uid;
    p.id = UUID.randomUUID();
    p.role = s.role();
    p.created = Instant.now();
    p.items = json.write(
      generator
        .generate(s, profile == null ? null : profile.fields(), p)
        .stream()
        .map(q -> new Item(q, "", null))
        .toList()
    );
    return view(db.save(p));
  }

  Session update(Practice p, int index, String answer) {
    if (p.finished != null) throw Errors.fail(409, "Session already closed");
    var items = view(p).items();
    if (answer != null) {
      if (index < 0 || index >= items.size()) throw Errors.fail(
        404,
        "Unknown question"
      );
      items.set(index, new Item(items.get(index).prompt(), answer, null));
    } else {
      items = evaluation.grade(p, items);
      p.score = analytics.score(items);
      p.finished = Instant.now();
      LoggerFactory.getLogger(getClass()).info(
        "session_finished mode={} count={}",
        p.mode,
        items.size()
      );
    }
    p.items = json.write(items);
    return view(db.save(p));
  }
}

@RestController
@RequestMapping("/api")
class Api {

  final Interviews service;
  final Ratings ratings;

  Api(Interviews i, Ratings r) {
    service = i;
    ratings = r;
  }

  UUID uid(Principal p) {
    return UUID.fromString(p.getName());
  }

  @GetMapping("/home")
  Home home(Principal p) {
    return new Home(
      service.generator.provider.enabled(),
      service.resumes.profiles.existsById(uid(p)),
      service.db
        .findByOwnerOrderByCreatedDesc(uid(p))
        .stream()
        .map(service::view)
        .toList()
    );
  }

  @GetMapping("/resume")
  Resume get(Principal p) {
    return service.resumes.get(uid(p));
  }

  @PostMapping(value = "/resume", consumes = "multipart/form-data")
  Resume upload(
    Principal p,
    @RequestPart MultipartFile file
  ) throws java.io.IOException {
    return service.resumes.upload(uid(p), file);
  }

  @PutMapping("/resume")
  Resume edit(Principal p, @Valid @RequestBody Fields f) {
    return service.resumes.save(
      service.resumes.profiles
        .findById(uid(p))
        .orElseThrow(() -> Errors.fail(404, "Missing resume")),
      f
    );
  }

  @DeleteMapping("/resume")
  void remove(Principal p) {
    service.resumes.profiles.deleteById(uid(p));
  }

  @PostMapping("/sessions")
  Session start(Principal p, @Valid @RequestBody Setup s) {
    return service.start(uid(p), s);
  }

  @GetMapping("/sessions/{id}")
  Session getOne(Principal p, @PathVariable UUID id) {
    return service.view(service.owned(uid(p), id));
  }

  @PutMapping("/sessions/{id}/{index}")
  Session save(
    Principal p,
    @PathVariable UUID id,
    @PathVariable int index,
    @Valid @RequestBody Answer answer
  ) {
    return service.update(service.owned(uid(p), id), index, answer.answer());
  }

  @PostMapping("/sessions/{id}/finish")
  Session finish(Principal p, @PathVariable UUID id) {
    return service.update(service.owned(uid(p), id), 0, null);
  }

  @DeleteMapping("/sessions/{id}")
  void delete(Principal p, @PathVariable UUID id) {
    service.db.delete(service.owned(uid(p), id));
  }

  @PutMapping("/sessions/{id}/rating")
  void rate(Principal p, @PathVariable UUID id, @RequestParam boolean helpful) {
    var session = service.owned(uid(p), id);
    if (session.finished == null) throw Errors.fail(409, "Finish first");
    Rating r = new Rating();
    r.id = id;
    r.sessionId = id;
    r.helpful = helpful;
    ratings.save(r);
  }
}
