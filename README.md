# Rock Paper Scissors (Java + Spring Boot)

An interactive Rock Paper Scissors website. The game rules and the computer's random choice run in Java on the server, and the page talks to it through a small API.

## Features

- Animated "Rock... Paper... Scissors... SHOOT!" countdown with pumping hands
- Hands reveal with a pop, the winner glows, confetti on a win, screen shake on a loss
- Scoreboard, round counter and win-streak counter
- Game modes: Best of 3, Best of 5, Best of 9, Endless (click the mode button)
- Match-over popup with "Play again"
- Last 10 rounds shown as W / L / D dots
- Sound effects made in the browser (toggle with the speaker button)
- Keyboard play: press **R**, **P** or **S**
- Works on phones and laptops

## Requirements

- Java 17 or newer
- Maven 3.8 or newer

## Run locally

```bash
mvn spring-boot:run
```

Open http://localhost:8080

## Build a runnable jar

```bash
mvn package
java -jar target/app.jar
```

## Deploy for free on Render

1. Push this folder to a GitHub repository (`pom.xml` must be at the top level).
2. On https://render.com choose **New > Web Service** and connect the repo.
3. Choose **Docker** as the runtime (a `Dockerfile` is included). Leave build and start commands empty.
4. Pick the **Free** instance type and click **Create Web Service**.
5. Wait 3 to 6 minutes. When it says **Live**, open the URL shown at the top.

The app reads the `PORT` environment variable, so it also works on Railway and Fly.io.

## How it works

```
pom.xml                                  Maven build file
Dockerfile                               For deployment
src/main/java/com/example/rps/
    RpsApplication.java                  App entry point
    GameController.java                  Game rules + POST /api/play
src/main/resources/
    application.properties               Port setting
    static/index.html, style.css, app.js The page, look and animations
```

API: `POST /api/play` with `{"choice": "rock"}` returns
`{"player":"rock","computer":"scissors","result":"win"}`.
`result` is `win`, `lose` or `draw`.

## Ideas to extend

- Add Lizard and Spock
- Keep a high score using a database (Spring Data JPA)
- Make the computer learn your habits and counter your favourite move
- Add two-player online mode with WebSockets
