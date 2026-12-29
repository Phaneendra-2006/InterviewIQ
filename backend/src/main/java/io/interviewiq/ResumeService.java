package io.interviewiq;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

record Fields(
  @NotNull @Size(max = 2000) String skills,
  @NotNull @Size(max = 2000) String education,
  @NotNull @Size(max = 2000) String projects,
  @NotNull @Size(max = 2000) String experience,
  @NotNull @Size(max = 2000) String certifications
) {}

record Resume(String source, Fields fields) {}

@Service
class Json {

  private final ObjectMapper mapper;

  Json(ObjectMapper mapper) {
    this.mapper = mapper;
  }

  String write(Object o) {
    try {
      return mapper.writeValueAsString(o);
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  <T> T read(String s, Class<T> type) {
    try {
      return mapper.readValue(s, type);
    } catch (Exception e) {
      throw new IllegalArgumentException("Invalid data");
    }
  }
}

@Service
class PdfFiles {

  String extract(byte[] data) {
    if (
      data.length < 5 ||
      !new String(
        data,
        0,
        5,
        java.nio.charset.StandardCharsets.US_ASCII
      ).equals("%PDF-")
    ) throw Errors.fail(415, "Select a real PDF");
    try (var doc = Loader.loadPDF(data)) {
      if (
        doc.isEncrypted() || doc.getNumberOfPages() > 10
      ) throw new java.io.IOException();
      String text = new PDFTextStripper()
        .getText(doc)
        .replace("\u0000", "")
        .strip();
      if (
        text.length() < 10 || text.length() > 40000
      ) throw new java.io.IOException();
      return text;
    } catch (Exception e) {
      throw Errors.fail(
        422,
        "Use a searchable, unlocked PDF up to 10 pages and 40,000 characters"
      );
    }
  }
}

@Service
class Analyzer {

  Fields analyze(String text) {
    var skills = Arrays.stream(
      "Java,Python,JavaScript,TypeScript,SQL,React,Node.js,Spring Boot,C++,Docker,AWS,Excel,Tableau,Power BI,PostgreSQL,Git,HTML,CSS,Figma,Machine Learning,Leadership,Communication,Marketing,Sales,Product Management,Go,Kubernetes,Angular,Testing,Data Analysis".split(
        ","
      )
    )
      .filter(s ->
        Pattern.compile("(?i)(?<!\\w)" + Pattern.quote(s) + "(?!\\w)")
          .matcher(text)
          .find()
      )
      .toList();
    String[] parts = { "", "", "", "" };
    int section = -1;
    for (String line : text.split("\\R")) {
      String heading = line.strip().toLowerCase().replace(":", "");
      if (
        heading.matches(
          "((work|professional|relevant|academic|personal|technical) )?(skills|experience|education|projects?|certifications?|summary|awards|interests)"
        )
      ) {
        section = heading.contains("education")
          ? 0
          : heading.contains("project")
            ? 1
            : heading.contains("experience")
              ? 2
              : heading.contains("certif")
                ? 3
                : -1;
      } else if (section >= 0 && parts[section].length() < 1900) parts[
        section
      ] += (line + "\n").substring(
        0,
        Math.min(2000 - parts[section].length(), line.length() + 1)
      );
    }
    return new Fields(
      String.join(", ", skills),
      parts[0],
      parts[1],
      parts[2],
      parts[3]
    );
  }
}

@Service
class ResumeService {

  final Profiles profiles;
  final Json json;
  final Analyzer analyzer;
  final PdfFiles files;

  ResumeService(Profiles p, Json j, Analyzer a, PdfFiles f) {
    profiles = p;
    json = j;
    analyzer = a;
    files = f;
  }

  Resume get(UUID id) {
    return profiles
      .findById(id)
      .map(p -> new Resume(p.source, json.read(p.fields, Fields.class)))
      .orElse(null);
  }

  Resume upload(UUID id, MultipartFile file) throws java.io.IOException {
    if (!"application/pdf".equals(file.getContentType())) throw Errors.fail(
      415,
      "Use a PDF"
    );
    Profile p = new Profile();
    p.id = id;
    p.pdf = file.getBytes();
    p.source = files.extract(p.pdf);
    return save(p, analyzer.analyze(p.source));
  }

  Resume save(Profile p, Fields f) {
    p.updated = Instant.now();
    p.fields = json.write(f);
    profiles.save(p);
    return new Resume(p.source, f);
  }
}
