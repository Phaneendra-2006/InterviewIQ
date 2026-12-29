package io.interviewiq;

import org.springframework.stereotype.Controller;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
@Profile("cloud")
class BrowserRoutes {
  @GetMapping({"/login", "/register", "/demo", "/dashboard", "/resume", "/lab",
    "/setup", "/written", "/topics", "/session/{id}", "/analytics", "/history"})
  String client() { return "forward:/index.html"; }
}
