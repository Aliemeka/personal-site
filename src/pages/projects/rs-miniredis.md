---
layout: ../../layouts/Project.astro
title: "Rust Mini-Redis"
description: "A lightweight in-memory key-value store inspired by Redis, built with Rust and Tokio and published on crates.io: an async TCP server with strings, lists, hashes and automatic key expiry."
summary: "A Redis-style store in Rust"
category: "Tools"
pubDate: "2026-02-23"
author: "Emeka Allison"
rss: true
tags: ["Rust", "Tokio", "TCP", "Concurrency", "Systems Programming", "crates.io"]
---

# Rust Mini-Redis - An In-Memory Store You Can Read in One Sitting

Rust Mini-Redis is a lightweight, in-memory key-value store inspired by Redis, built with Rust and Tokio. It runs an async TCP server that handles many clients at once, stores strings, lists and hashes, and expires keys automatically. The whole thing is about 270 lines of Rust.

It's published on crates.io as [`rs-miniredis`](https://crates.io/crates/rs-miniredis), so you can install it as a command-line server or embed it in your own Tokio app. The source is on [GitHub](https://github.com/Aliemeka/rs-miniredis) under the MIT licence.

## Why I Built This

Redis is one of those tools you use daily without thinking much about how it works. I built this to understand the internals: how keys expire, how a TCP server handles concurrent connections, and how you model different data types in memory. Rust was the natural choice because it forces you to think carefully about ownership and concurrency, which are exactly the things that matter in a storage engine.

## Install

You need a stable Rust toolchain with 2024-edition support (Rust 1.85 or newer). If you don't have one, install it with [rustup](https://rustup.rs/).

Install the server globally from crates.io:

```sh
cargo install rs-miniredis
```

Cargo puts the `rs-miniredis` binary in `~/.cargo/bin`. Start it:

```sh
rs-miniredis
```

```
Mini-Redis with Active TTL running on 127.0.0.1:6379
```

If your shell can't find the command, add Cargo's bin folder to your `PATH`:

```sh
export PATH="$HOME/.cargo/bin:$PATH"
```

To upgrade, run the install command again. To remove it:

```sh
cargo uninstall rs-miniredis
```

### Options

| Flag | Default | What it does |
|---|---|---|
| `--host <address>` | `127.0.0.1` | Interface to listen on |
| `-p`, `--port <port>` | `6379` | Port to listen on |

```sh
rs-miniredis --port 6380
```

Port 6379 is the standard Redis port, so if you already run Redis locally, pick another one.

> **Keep it local.** There's no authentication, so only use `--host 0.0.0.0` on a network you trust.

### Or run from source

```sh
git clone https://github.com/Aliemeka/rs-miniredis.git
cd rs-miniredis
cargo run -- --port 6380
```

## Architecture

<figure class="arch-diagram">
<svg viewBox="0 0 760 540" role="img" aria-labelledby="mr-arch-title mr-arch-desc">
<title id="mr-arch-title">Rust Mini-Redis architecture</title>
<desc id="mr-arch-desc">main.rs parses the host and port and calls run_server. run_server binds a TCP listener, spawns an auto_expire task that sweeps expired keys every second, and spawns one handle_client task per connection. Every task shares one State: an Arc around a RwLock-protected HashMap of keys to values and expiry instants.</desc>
<defs>
<marker id="mr-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arch-arrowhead" d="M0,0 L10,5 L0,10 z"/></marker>
</defs>
<rect class="arch-box" x="40" y="20" width="200" height="72" rx="12"/>
<text class="arch-subtitle" x="58" y="46">main.rs</text>
<text class="arch-mono arch-muted" x="58" y="72">clap: --host, -p</text>
<rect class="arch-box" x="280" y="20" width="130" height="72" rx="10"/>
<text class="arch-subtitle" x="296" y="46">TCP client</text>
<text class="arch-label" x="296" y="70">nc · telnet</text>
<rect class="arch-box" x="435" y="20" width="130" height="72" rx="10"/>
<text class="arch-subtitle" x="451" y="46">TCP client</text>
<text class="arch-label" x="451" y="70">nc · telnet</text>
<rect class="arch-box" x="590" y="20" width="130" height="72" rx="10"/>
<text class="arch-subtitle" x="606" y="46">TCP client</text>
<text class="arch-label" x="606" y="70">nc · telnet</text>
<line class="arch-line" x1="345" y1="92" x2="345" y2="126" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="500" y1="92" x2="500" y2="126" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="655" y1="92" x2="655" y2="126" marker-end="url(#mr-arrow)"/>
<path class="arch-line" d="M140 92 V 164 H 278" fill="none" marker-end="url(#mr-arrow)"/>
<text class="arch-label" x="150" y="154">host:port</text>
<rect class="arch-box arch-core" x="280" y="128" width="440" height="76" rx="12"/>
<text class="arch-title" x="300" y="158">run_server</text>
<text class="arch-mono arch-muted" x="700" y="158" text-anchor="end">runner.rs</text>
<text class="arch-mono" x="300" y="186">TcpListener::bind → accept loop</text>
<line class="arch-line" x1="345" y1="204" x2="345" y2="246" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="500" y1="204" x2="500" y2="246" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="655" y1="204" x2="655" y2="246" marker-end="url(#mr-arrow)"/>
<path class="arch-line arch-dashed" d="M290 204 V 222 H 140 V 246" fill="none" marker-end="url(#mr-arrow)"/>
<text class="arch-label" x="512" y="230">tokio::spawn per connection</text>
<rect class="arch-box" x="40" y="248" width="200" height="96" rx="10"/>
<text class="arch-subtitle" x="58" y="274">auto_expire</text>
<text class="arch-label" x="58" y="298">background task · every 1 s</text>
<text class="arch-mono arch-muted" x="58" y="324">db.retain(unexpired)</text>
<rect class="arch-box arch-inner" x="280" y="248" width="130" height="96" rx="10"/>
<text class="arch-mono" x="296" y="274">handle_client</text>
<text class="arch-label" x="296" y="298">read a line</text>
<text class="arch-label" x="296" y="318">parse → reply</text>
<rect class="arch-box arch-inner" x="435" y="248" width="130" height="96" rx="10"/>
<text class="arch-mono" x="451" y="274">handle_client</text>
<text class="arch-label" x="451" y="298">read a line</text>
<text class="arch-label" x="451" y="318">parse → reply</text>
<rect class="arch-box arch-inner" x="590" y="248" width="130" height="96" rx="10"/>
<text class="arch-mono" x="606" y="274">handle_client</text>
<text class="arch-label" x="606" y="298">read a line</text>
<text class="arch-label" x="606" y="318">parse → reply</text>
<line class="arch-line arch-dashed" x1="140" y1="344" x2="140" y2="386" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="345" y1="344" x2="345" y2="386" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="500" y1="344" x2="500" y2="386" marker-end="url(#mr-arrow)"/>
<line class="arch-line" x1="655" y1="344" x2="655" y2="386" marker-end="url(#mr-arrow)"/>
<text class="arch-label" x="150" y="370">write lock</text>
<text class="arch-label" x="357" y="370">read or write lock, per command</text>
<rect class="arch-box arch-core" x="40" y="388" width="680" height="104" rx="12"/>
<text class="arch-title" x="62" y="418">State</text>
<text class="arch-mono arch-muted" x="698" y="418" text-anchor="end">state.rs · shared as Arc&lt;State&gt;</text>
<text class="arch-mono" x="62" y="446">RwLock&lt;HashMap&lt;String, (Value, Instant)&gt;&gt;</text>
<text class="arch-mono arch-muted" x="62" y="472">Value = String(String) · VecStr(Vec&lt;String&gt;) · Hash(HashMap&lt;String, String&gt;)</text>
<text class="arch-label" x="380" y="522" text-anchor="middle">Expired keys are hidden on read and removed by the sweep within a second.</text>
</svg>
</figure>

The crate is both a binary and a library, split across four files:

```
src/
├── main.rs     # the `rs-miniredis` binary: parses --host/--port with clap, starts the server
├── lib.rs      # the library: exports `run_server` and `KeyStore`
├── runner.rs   # TCP server, connection handling, command parsing, expiry sweeper
└── state.rs    # the store: Value enum, RwLock'd HashMap, TTL-aware get/set/delete
```

### One task per connection

`run_server` binds a `TcpListener` and loops on `accept()`. Every new connection gets its own Tokio task running `handle_client`, so a slow client never blocks anyone else, and thousands of idle connections cost almost nothing because Tokio tasks are cheap green threads rather than OS threads.

Each client task splits the socket into a reader and a writer, wraps the reader in a `BufReader`, and processes one command per line, writing a reply after each.

### The shared store

All tasks share a single `State`, wrapped in an `Arc` so each task holds a cheap reference-counted handle:

```rust
pub enum Value {
    String(String),
    VecStr(Vec<String>),
    Hash(HashMap<String, String>),
}

type Db = Arc<RwLock<HashMap<String, (Value, Instant)>>>;
```

Every key maps to its value and the `Instant` it expires. Access goes through a `std::sync::RwLock`, which lets many clients read at once while writes get exclusive access:

- **Read lock:** `GET`, `EXISTS`, `TYPE`
- **Write lock:** `SET`, `UPDATE`, `DEL`, `RENAME`, `CLEARALL`, and the expiry sweep

It's a standard-library lock rather than Tokio's async one. That works because the lock is never held across an `.await`: each operation takes it, touches the map and releases it immediately, so no task ever parks while holding it.

### Two ways keys expire

Expiry runs on two layers, much like real Redis:

1. **Lazy expiry on read.** `get` only returns a value if `Instant::now()` is before its expiry, so an expired key is invisible the moment its time is up, even if it hasn't been deleted yet.
2. **An active sweep.** A background `auto_expire` task wakes every second, takes the write lock and runs `retain` to drop every expired entry, so memory is reclaimed even for keys nobody reads again.

The sweep scans the whole map each second, which is simple and fine at this scale. Real Redis instead samples a handful of keys with expiries several times a second, so the cost stays flat as the dataset grows.

### Inferring types

There's no separate command per type. `SET` and `UPDATE` infer the type from the value's text:

| Value contains | Stored as | Example |
|---|---|---|
| no comma | `String` | `Alice` |
| commas, no colons | `VecStr` (a list) | `red,green,blue` |
| commas and colons | `Hash` (a map) | `name:Alice,age:30` |

Each hash pair is split on its first `:`, so in `site:https://x.dev,owner:Emeka` the `site` field keeps its full URL.

## Commands

The protocol is plain text: one command per line, arguments separated by spaces, and every reply ends with `\r\n`. Command names are case-insensitive; keys and values are case-sensitive.

| Command | Syntax | Reply |
|---|---|---|
| `SET` | `SET <key> <value> [ttl]` | `OK`. TTL in seconds, default 60 |
| `GET` | `GET <key>` | `<value>, type: <Type>`, or `Nil` if missing or expired |
| `UPDATE` | `UPDATE <key> <value> [ttl]` | `OK`, or `Error: Key does not exist`. Can change the type |
| `DEL` / `DELETE` | `DEL <key>` | `OK` (even if the key didn't exist) |
| `EXISTS` | `EXISTS <key>` | `YES` or `NO` |
| `RENAME` | `RENAME <old> <new>` | `OK`, or `Error: Key does not exist`. Resets the TTL to 60 s |
| `TYPE` | `TYPE <key>` | `String`, `VecStr`, `Hash`, or `Nil` |
| `CLEARALL` | `CLEARALL` | `OK`. Removes every key |
| `PING` | `PING` | `PONG` |

Anything else gets `Unknown command`, and an empty line gets `Error: Empty command`.

## Usage Guide

These walkthroughs use NetCat (`nc`), which comes with macOS and most Linux distributions. Start the server in one terminal, then connect from another.

### 1. Open a session

```sh
nc 127.0.0.1 6379
```

On Linux, use `nc -q 0 127.0.0.1 6379` so the connection closes cleanly. Then type commands and press Enter after each:

```
PING
PONG
SET name Alice 120
OK
GET name
Alice, type: String
EXISTS name
YES
TYPE name
String
```

The server logs `New client connected: <address>` for every connection. Press `Ctrl+C` to leave the session.

### 2. Store lists and hashes

```
SET fruits apple,banana,mango
OK
GET fruits
apple,banana,mango, type: VecStr
SET user name:Alice,age:30,city:Lagos
OK
GET user
name:Alice,age:30,city:Lagos, type: Hash
```

Hashes are backed by a `HashMap`, so the order of pairs in a `GET` reply isn't guaranteed.

### 3. Watch keys expire

Give a key a 5-second TTL, read it straight away, then again after a few seconds:

```
SET session abc123 5
OK
GET session
abc123, type: String
GET session
Nil
```

The second `GET` returns `Nil` as soon as the 5 seconds are up, and the background sweep removes the key from memory within the next second. Every key has a TTL: leave it out and it defaults to 60 seconds.

### 4. Update, rename and delete

`UPDATE` replaces a value and its TTL, and can change its type:

```
SET team Alice
OK
UPDATE team Alice,Bob,Chi 300
OK
TYPE team
VecStr
RENAME team squad
OK
DEL squad
OK
EXISTS squad
NO
```

Note that `RENAME` gives the new key a fresh 60-second TTL rather than keeping the old one. `CLEARALL` wipes everything at once.

### 5. Send one-off commands

To run a single command without an interactive session, pipe it in:

```sh
echo "SET name Alice 120" | nc 127.0.0.1 6379
echo "GET name" | nc 127.0.0.1 6379
echo "PING" | nc 127.0.0.1 6379
```

This is handy in shell scripts.

### 6. Embed it in your own app

The crate is also a library. Add it, plus Tokio, to your project:

```sh
cargo add rs-miniredis
cargo add tokio --features full
```

Then start a server from your own code:

```rust
use rs_miniredis::{run_server, KeyStore};

#[tokio::main]
async fn main() {
    let state = KeyStore::new();
    run_server("127.0.0.1:6379", state).await.unwrap();
}
```

`KeyStore` is the store type (`State`), and `run_server` runs the listener, the per-connection tasks and the expiry sweeper until the process exits.

## Know the Limits

Rust Mini-Redis is a learning project, so it's deliberately smaller than Redis:

- **Its own text protocol, not RESP.** Redis clients like `redis-cli` and Redis client libraries speak RESP, so they can't talk to it. Use `nc`, `telnet` or a raw TCP socket.
- **No spaces in values.** Arguments are split on whitespace, so `Hello world` would be read as two arguments.
- **Memory only.** There's no persistence: restarting the server clears everything.
- **No authentication**, no size limit and no eviction policy.
- **Every key expires.** There's no way to store a key without a TTL, and an invalid TTL falls back to 60 seconds.

## What I Learned

Building this made Tokio's model click: cheap tasks per connection, an `Arc` for shared ownership across tasks, and a lock that's held only for the instant it's needed. It also showed me why Redis combines lazy and active expiry. Lazy checks keep reads correct for free, while the sweep stops forgotten keys from leaking memory.

Publishing to crates.io was its own lesson. Splitting the code into a library (`lib.rs`) and a thin binary (`main.rs`) meant the same server could ship as both a CLI and an embeddable crate.

## Technologies Used

- **[Rust](https://rust-lang.org/)** (2024 edition) for memory safety without a garbage collector
- **[Tokio](https://tokio.rs/)** for the async runtime, TCP networking, task spawning and timers
- **[clap](https://docs.rs/clap/)** for the `--host` and `--port` flags

## Source Code

Install it from [crates.io](https://crates.io/crates/rs-miniredis), read the API docs on [docs.rs](https://docs.rs/rs-miniredis), or browse the source on [GitHub](https://github.com/Aliemeka/rs-miniredis).
