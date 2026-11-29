# best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/BeastOrange/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/BeastOrange/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

## Ember Clash

**Ember Clash** is an original two-player 2D canvas fighting game built for the make.fun competition `best-two-player-fighting-game-20261129-1200`. It runs completely offline in any modern desktop browser from static files with zero external dependencies, no build step, and no network requests. All visuals are drawn procedurally via HTML5 Canvas 2D and all sound effects and dynamic music are synthesized in real-time with WebAudio.

### Fighters

- **Ember** (Player 1, Crimson): A fierce, close-range fire puncher.
  - *Light Punch*: Rapid jabs (6 damage).
  - *Heavy Kick*: High roundhouse kick (12 damage).
  - *Special Move ("Ember Blast")*: Fire projectile hurled across the arena (costs 50 meter, 18 damage).
- **Gale** (Player 2, Teal): An agile, long-reach wind striker.
  - *Light Punch*: Quick defensive swipe (6 damage).
  - *Heavy Kick*: Long-range sweeping kick (12 damage).
  - *Special Move ("Gale Rush")*: Lunging wind strike cutting across the arena (costs 50 meter, 18 damage).

### Gameplay Rules & Mechanics

- **Match Format**: Best of 3 rounds, 60-second round timer, 100 HP per fighter.
- **Combat Systems**:
  - Auto-turn facing logic, corner clamping, body collision pushback.
  - High and low blocking (hold back or down-back; reduces incoming damage to 1 chip).
  - Meter building upon dealing and taking damage (up to 100 max meter).
  - Impact hitstop (frame freeze), animated hit sparks, landing dust, and screen shake.
  - Knockout slow-motion effect with a prominent "K.O." banner and round victory tallies.
  - Match winner screen with instantaneous rematch capability (`R`).
  - Pause menu (`P` or `Esc`) and instant audio mute toggle (`M`).

### Controls

| Action | Player 1 (Ember) | Player 2 (Gale) |
| :--- | :--- | :--- |
| **Move Left / Right** | `A` / `D` | `Left Arrow` / `Right Arrow` |
| **Jump / Air Attack** | `W` | `Up Arrow` |
| **Crouch / Low Block** | `S` | `Down Arrow` |
| **High Block** | Hold Back (`A` when facing right) | Hold Back (`Right Arrow` when facing left) |
| **Light Punch** | `F` | `K` |
| **Heavy Kick** | `G` | `L` |
| **Special Move** | `H` (requires 50 meter) | `;` (semicolon, requires 50 meter) |

#### System Controls
- **Pause / Resume**: `P` or `Escape`
- **Toggle Mute**: `M`
- **Rematch (on match end)**: `R`
- **Menu Interaction**: Mouse click on buttons or press `Enter` / `Space`

### How to Run Locally

Start the local server using Node:

```bash
node serve.ts
```

Then open your browser to:

```text
http://localhost:8080
```

<sub>Entered on [make.fun](https://make.fun/?ref=y06n3knp&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
