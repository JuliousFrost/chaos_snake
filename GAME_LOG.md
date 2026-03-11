# Main Game Log

Code-verified baseline snapshot of the current live build.

Source of truth:
- The current playable browser build opened through `index.html`

Purpose:
- This is the master reference for the current game.
- Future balance changes, content additions, and reworks should be added as patch notes below this baseline.

## Current Build Identity

- Title: Chaos Snake Battle
- Platform: browser game running on a single fullscreen canvas
- Core objective: be the last snake alive
- Match type: 1 player snake plus 9 AI snakes
- World size: 2600 x 1500
- Arena behavior: starts full size and shrinks as snakes are eliminated

## Playable Features

- Real-time snake arena combat
- 10 total snakes per match
- Player-controlled snake plus named AI rivals
- HP-based body growth and shrinkage
- Boost movement that spends HP
- Rocket attack
- Triple-rocket buff
- Hold-to-charge spear/fang dash
- Shield buff that reduces incoming damage
- Collectible fruit for healing and buffs
- Late-game landmine phase
- Shrinking arena pressure
- Collision damage from walls, head crashes, and body crashes
- Kill feed
- Leaderboard
- Radar/minimap
- Pause overlay with quick reference
- Impact shake toggle
- Post-death spectator camera
- End-of-match winner screen

## Roster

- PLAYER
- NOVA FANG
- VANTA COIL
- VOLT BASILISK
- ACID BYTE
- SOLAR VENOM
- ION REAPER
- EMBER CIRCUIT
- NEON WRAITH
- RIFT VIPER

## Controls

- Turn left: `A` or `Left Arrow`
- Turn right: `D` or `Right Arrow`
- Boost: `W` or `Up Arrow`
- Fire rockets: `Space`
- Hold fang dash: `F`
- Pause: `Esc` or `P`
- Restart match: `R`
- Toggle impact shake while paused: `C`
- Browser window blur also pauses the game

## Match Rules

- Win condition: only 1 snake remains alive
- If no snake remains alive, the result is `TOTAL ANNIHILATION`
- After the player dies, the camera follows the current leader until restart
- Arena shrink is tied to alive count, not time

## Core Balance Numbers

### Match Setup

| Setting | Value | Notes |
|---|---:|---|
| Total snakes | 10 | 1 player + 9 AI |
| Player start HP | 34 | Fixed |
| AI start HP | 30-37 | Random integer |
| Max HP | 58 | Hard cap |
| World width | 2600 | Full map |
| World height | 1500 | Full map |
| Arena minimum scale | 0.58 | Final arena size floor |
| Spawn margin | 170 | Distance from world edges |
| Spawn safe radius | 220 | Minimum spacing between initial spawns |

### Movement And Body Scaling

| Setting | Value | Notes |
|---|---:|---|
| Base move speed | 208 | Units per second |
| Boost speed | 316 | Units per second |
| Turn rate | 3.08 | Radians per second |
| Segment spacing | 13 | Body spacing target |
| Head radius formula | `14 + (HP / 58) * 3.2` | Grows with HP |
| Body segment formula | `round(10 + HP * 0.42)` | Clamped to 11-38 segments |
| Min boost HP | 10 | Cannot keep boosting at or below this HP |
| Boost HP drain interval | 0.24s | Drain tick |
| Boost HP drain per tick | 0.35 HP | About 1.46 HP per second |

### Rockets

| Setting | Value | Notes |
|---|---:|---|
| Rocket speed | 760 | Units per second |
| Rocket lifetime | 1.12s | Approx range 851 units before expiry |
| Rocket cooldown | 0.72s | Shared cooldown |
| Rocket damage | 2.4 | Body hit |
| Rocket head-hit damage | 2.76 | `2.4 x 1.15` |
| Rocket radius | 7 | Collision size |
| Triple spread | 0.15 | Radians left/right from center rocket |
| Max active rockets | 72 | Hard cap |

### Fang Dash / Charge

| Setting | Value | Notes |
|---|---:|---|
| Charge hold time | 1.5s | Must be fully held |
| Charge cooldown | 1.9s | Starts after launch |
| Charge dash speed | 520 | Units per second |
| Charge dash duration | 1.02s | Active dash window |
| Charge impact damage | 5.8 | Used on charging body impact |
| Charge hit cooldown | 0.34s | Post-impact cooldown |
| Min HP to begin charge | 6 | Charge is disabled at or below this HP |
| Dash turn modifier | 58% | Turn rate is reduced while dashing |

### Collision Damage

| Setting | Value | Notes |
|---|---:|---|
| Wall damage | 1.35 | Applied on wall contact |
| Wall hit cooldown | 0.32s | Repeat interval |
| Head crash damage | 1.45 | Both snakes take it |
| Head crash cooldown | 0.24s | Shared collision gate |
| Body crash damage | 1.15 | Head into enemy body |
| Body crash cooldown | 0.38s | Repeat interval |
| Minimum final damage | 0.2 | After mitigation floor |

### Fruit Economy

| Setting | Value | Notes |
|---|---:|---|
| Base fruit target | 24 | Baseline live fruit count |
| Extra base fruit | `alive - 6` | Only when more than 6 snakes alive |
| Upgrade fruit target | 8 | Baseline live upgrade count |
| Extra upgrade fruit | `floor((alive - 2) / 4)` | Only when more than 2 snakes alive |
| Fruit spawn margin | 120 | Keeps drops away from map edges |
| Basic fruit heal | 2-4 HP | Random integer |
| Upgrade fruit heal | 1 HP | Flat heal on pickup |
| Upgrade fruit radius | 18 | Basic fruit radius is random 9-12 |
| Upgrade type chance | Speed 38%, Triple 32%, Shield 30% | Random roll |

### Buff Durations And Effects

| Buff | Duration | Effect |
|---|---:|---|
| Speed | 9s | `+72` base speed and `+84` boost speed |
| Triple | 8s | Fires 3 rockets instead of 1 |
| Shield | 10s | Reduces incoming damage by 45% |

### Landmine Phase

| Setting | Value | Notes |
|---|---:|---|
| Activation threshold | 6 snakes alive or fewer | Late-game only |
| First mine delay | 1.2s | After mine phase starts |
| Spawn interval | 4.8s-8s | Random |
| Max active mines | 5 | Hard cap |
| Mine radius | 16 | Collision size |
| Head-hit damage | 14 | Massive burst damage |
| Body-hit damage | 11 | Slightly lower than head hit |
| Mine trigger cooldown | 0.85s | Per-snake anti-repeat gate |
| Mine spawn padding | 110 | Uses arena-only safe spawn |

### AI Timing And Thresholds

| Setting | Value | Notes |
|---|---:|---|
| AI think interval | 0.16s-0.28s | Random refresh |
| Near-wall margin | 120 | AI steers back toward center |
| Mine avoidance radius | 180 | AI steers away from active mine positions |
| Boost engage range | 190-520 | Distance to nearest enemy |
| AI fire range | Under 340 | Requires angle check |
| AI fire angle gate | 0.24 rad | About 13.8 degrees |
| AI charge range | Under 135 | Requires angle and HP check |
| AI charge angle gate | 0.44 rad | About 25.2 degrees |

### UI / Feedback Caps

| Setting | Value | Notes |
|---|---:|---|
| Max particles | 560 | Visual cap |
| Feed item life | 4.2s | Feed history timer |
| Feed max stored | 4 | Only latest four are kept |
| Feed rows shown | 3 | HUD display limit |
| Device pixel ratio cap | 2 | Rendering cap |

## Mechanical Behavior

### Snake Growth

- HP directly changes body size.
- More HP means a larger head and more body segments.
- Healing immediately resizes the snake upward.
- Damage immediately shrinks the snake downward.

### Boosting

- Boost increases speed only while HP is above 10.
- Boost drains HP in repeated ticks, not a continuous stream.
- Boosting is disabled while charging a fang dash.

### Rockets

- Normal state fires 1 rocket.
- Triple buff fires 3 rockets on the same cooldown.
- Rockets hit enemy heads and bodies.
- Rockets do not collide with arena walls.
- Rockets expire by lifetime, by leaving the world bounds, or by hitting a snake.

### Fang Dash

- Fang dash must be charged by holding `F`.
- Releasing early does not fire it.
- Charge meter decays quickly if the button is not held.
- During an active dash, the snake moves faster but turns worse.
- While holding charge, the snake cannot boost.
- While holding charge or dashing, shooting is suppressed.

### Fruit

- Basic fruit heals and increments fruit count.
- Upgrade fruit grants a buff and heals for 1 HP.
- Fruits are replenished during the match to maintain target counts.
- Eliminated snakes drop extra fruit around the death point.

### Arena Shrink

- Arena size is based on alive snakes using this formula:
- `targetScale = 0.58 + (1 - 0.58) * ((aliveCount - 1) / (totalSnakes - 1))`
- With 10 snakes alive, scale is `1.0`
- With 1 snake alive, scale is `0.58`
- The shrink interpolates smoothly instead of snapping instantly

### Landmine Phase

- Mines do not appear early.
- Mine phase starts once the match reaches 6 survivors or fewer.
- Mines spawn only inside the current arena.
- Both head and body segments can trigger them.

### Scoring And Ranking

- Score formula is:
- `score = round(kills * 120 + fruits * 18 + hp * 10 + survival * 3)`
- Leaderboard sorting priority is:
- Alive status first
- Then kills
- Then HP
- Then score
- After the player dies, spectator camera follows the current leader by kills, then HP

## AI Rules

- AI returns toward arena center when near a wall
- AI prioritizes fruit when low on HP
- AI prioritizes upgrade fruit when missing shield or triple
- AI chases nearby enemies if it has a reasonable HP advantage
- AI otherwise biases toward the weakest reachable enemy
- AI steers away from landmines inside the local danger radius

## Death Drops

- Eliminated snakes spawn fruit on death
- Death drop count is 4 fruits when total fruit count is under 34
- Death drop count is 2 fruits when total fruit count is 34 or more
- Each death-drop fruit has a 16% chance to be an upgrade fruit
- Death drops appear 26-70 units away from the death point

## Important Code-Verified Notes

- Fruit score bonuses are not persistent in practice.
- The fruit pickup code adds `+10` for basic fruit and `+28` for upgrade fruit, but `updateScore()` recalculates score from the main formula every frame. Effective long-term score comes from kills, fruit count, HP, and survival time.

- Upgrade fruit has an unused random value.
- Upgrade fruit is assigned a random value between 3 and 5, but current pickup logic ignores that value and always heals exactly 1 HP while applying the buff.

- Fang dash body impact is costly to the attacker.
- When a charging snake hits another snake's body, the charging snake takes the full `5.8` damage and the target body snake takes only `45%` of that value, or `2.61`.

- Shield reduces damage by multiplier, but damage never drops below `0.2`.

- Player and AI snakes do not all begin with ready rockets.
- Rocket cooldown starts at a random value from `0` to `0.504s`.

## Patch Notes

Add future changes below this line in patch-note format, using this file as the baseline reference.
