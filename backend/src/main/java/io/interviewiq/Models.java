package io.interviewiq;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

@Entity
class Account {

  @Id
  UUID id;

  String name, email, hash;
  long epoch;
}

@Entity
class Profile {

  @Id
  UUID id;

  byte[] pdf;
  String source, fields;
  Instant updated;
}

@Entity
class Practice {

  @Id
  UUID id;

  UUID owner;
  UUID previousId;
  Instant created, finished;
  String role, mode, items;
  Integer score;

  @Version
  Long revision;
}

@Entity
class Rating {

  @Id
  UUID id;

  UUID sessionId;
  boolean helpful;
}

interface Accounts extends JpaRepository<Account, UUID> {
  Optional<Account> findByEmail(String email);
}

interface Profiles extends JpaRepository<Profile, UUID> {}

interface Ratings extends JpaRepository<Rating, UUID> {}

interface Practices extends JpaRepository<Practice, UUID> {
  Optional<Practice> findByIdAndOwner(UUID id, UUID owner);
  List<Practice> findByOwnerOrderByCreatedDesc(UUID owner);
}
