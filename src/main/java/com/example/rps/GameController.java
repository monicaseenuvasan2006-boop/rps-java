package com.example.rps;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * The game logic lives here in Java.
 *
 *   POST /api/play   body: {"choice": "rock"}
 *                    reply: {"player":"rock","computer":"scissors","result":"win"}
 *                    result is one of: win, lose, draw
 */
@RestController
public class GameController {

    public record PlayRequest(String choice) {}

    public record PlayResponse(String player, String computer, String result) {}

    private static final List<String> CHOICES = List.of("rock", "paper", "scissors");

    /** Each key beats its value. */
    private static final Map<String, String> BEATS = Map.of(
        "rock", "scissors",
        "paper", "rock",
        "scissors", "paper"
    );

    @PostMapping("/api/play")
    public ResponseEntity<?> play(@RequestBody PlayRequest request) {
        String player = request.choice() == null ? "" : request.choice().toLowerCase();

        if (!CHOICES.contains(player)) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "choice must be rock, paper or scissors"));
        }

        String computer = CHOICES.get(ThreadLocalRandom.current().nextInt(CHOICES.size()));
        return ResponseEntity.ok(new PlayResponse(player, computer, decide(player, computer)));
    }

    static String decide(String player, String computer) {
        if (player.equals(computer)) {
            return "draw";
        }
        return BEATS.get(player).equals(computer) ? "win" : "lose";
    }

    @GetMapping("/health")
    public String health() {
        return "ok";
    }
}
