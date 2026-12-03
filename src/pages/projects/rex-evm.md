---
layout: ../../layouts/Project.astro
title: "rex-evm"
description: "A minimal Ethereum Virtual Machine written in Rust, with an evm CLI that runs raw bytecode, traces every opcode and reports gas, stack, return data and halt status."
summary: "A minimal Ethereum VM in Rust"
category: "Tools"
pubDate: "2026-05-08"
author: "Emeka Allison"
rss: true
tags:
  ["Rust", "Ethereum", "EVM", "Systems Programming", "Bytecode", "CLI"]
---

# rex-evm - A Lightweight EVM You Can Read

rex-evm is a minimal Ethereum Virtual Machine written in Rust, with a small CLI called `evm` for executing raw smart contract bytecode. Give it a hex string or a file, and it runs the code, optionally traces every opcode, and reports the final stack, return data, gas used and why execution halted.

It's small on purpose. The whole interpreter is a single dispatch loop over a typed opcode enum, so you can read it end to end and see exactly how the stack, memory, call frames and gas evolve.

## Why I Built This

Production EVM implementations like **revm**, **geth** and **Nethermind** are tightly coupled to full client stacks and bring large dependency trees. They're the right tools for running a node, but a lot of weight when all you want is to execute a piece of bytecode and inspect what's happening.

I wanted something I could drop onto any machine, run a hex string, and watch every step. Rust was the natural choice: the EVM is fundamentally a state machine over tightly-typed primitives (256-bit integers, byte arrays, address-keyed maps), and Rust's enums and exhaustive pattern matching map almost one-to-one onto opcode dispatch.

## Install

rex-evm needs a stable Rust toolchain that supports the 2024 edition (Rust 1.85 or newer). If you don't have one, install it with [rustup](https://rustup.rs/).

Install the `evm` command globally, straight from GitHub:

```sh
cargo install --git https://github.com/Aliemeka/rex-evm evm
```

Cargo builds the CLI in release mode and puts the `evm` binary in `~/.cargo/bin`. Check it's on your `PATH`:

```sh
evm --version
```

If your shell can't find it, add Cargo's bin folder to your `PATH` (rustup normally does this for you):

```sh
export PATH="$HOME/.cargo/bin:$PATH"
```

To update later, run the install command again with `--force`. To remove it:

```sh
cargo uninstall evm
```

> **Heads up:** go-ethereum also ships a tool called `evm`. If you have both installed, whichever comes first on your `PATH` wins. Run `which evm` to check.

### Or build from a clone

```sh
git clone https://github.com/Aliemeka/rex-evm.git
cd rex-evm
cargo build --release
./target/release/evm run --code 0x6001600201
```

From a clone you can also install globally with `cargo install --path bin/evm-cli`, or run without installing using `cargo run -q -p evm -- run --code 0x6001600201`.

## Architecture

<figure class="arch-diagram">
<svg viewBox="0 0 760 610" role="img" aria-labelledby="rex-arch-title rex-arch-desc">
<title id="rex-arch-title">rex-evm architecture</title>
<desc id="rex-arch-desc">The evm CLI decodes bytecode and builds a transaction for the evm-core interpreter. evm-core holds host state in Evm and per-call state in CallFrame, and runs execute_frame, which fetches, traces, charges gas and executes each opcode; CALL and CREATE push new frames. Both crates use the shared types, errors and constants in evm-lib.</desc>
<defs>
<marker id="rex-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arch-arrowhead" d="M0,0 L10,5 L0,10 z"/></marker>
</defs>
<rect class="arch-box" x="40" y="20" width="680" height="78" rx="12"/>
<text class="arch-title" x="62" y="50">evm CLI</text>
<text class="arch-mono arch-muted" x="62" y="76">bin/evm-cli · clap · hex</text>
<text class="arch-mono" x="698" y="50" text-anchor="end">run --code &lt;hex&gt; | --file &lt;path&gt;</text>
<text class="arch-mono arch-muted" x="698" y="76" text-anchor="end">[--trace] [--gas &lt;limit&gt;]</text>
<line class="arch-line" x1="380" y1="98" x2="380" y2="138" marker-end="url(#rex-arrow)"/>
<text class="arch-label" x="394" y="124">bytecode + Transaction + BlockEnv</text>
<rect class="arch-box arch-core" x="40" y="140" width="680" height="300" rx="12"/>
<text class="arch-title" x="62" y="170">evm-core</text>
<text class="arch-mono arch-muted" x="698" y="170" text-anchor="end">crates/core · the interpreter</text>
<rect class="arch-box arch-inner" x="64" y="188" width="300" height="104" rx="10"/>
<text class="arch-subtitle" x="82" y="214">Evm · host state</text>
<text class="arch-mono" x="82" y="240">world_state</text>
<text class="arch-mono arch-muted" x="82" y="260">substate · block_env</text>
<text class="arch-mono arch-muted" x="82" y="280">transaction · trace</text>
<rect class="arch-box arch-inner" x="396" y="188" width="300" height="104" rx="10"/>
<text class="arch-subtitle" x="414" y="214">CallFrame · one per call</text>
<text class="arch-mono" x="414" y="240">stack · memory · pc</text>
<text class="arch-mono arch-muted" x="414" y="260">gas_remaining · valid_jumpdests</text>
<text class="arch-mono arch-muted" x="414" y="280">caller · callee · code_address</text>
<line class="arch-line" x1="214" y1="292" x2="214" y2="326" marker-end="url(#rex-arrow)"/>
<line class="arch-line" x1="500" y1="292" x2="500" y2="326" marker-end="url(#rex-arrow)"/>
<line class="arch-line arch-dashed" x1="640" y1="326" x2="640" y2="292" marker-end="url(#rex-arrow)"/>
<rect class="arch-box arch-inner" x="64" y="328" width="632" height="96" rx="10"/>
<text class="arch-subtitle" x="82" y="354">execute_frame · dispatch loop</text>
<text class="arch-mono" x="82" y="380">fetch opcode → trace → charge gas → match &amp; execute → advance pc</text>
<text class="arch-mono arch-muted" x="82" y="404">CALL · CREATE: snapshot state, run child frame, restore on revert</text>
<line class="arch-line" x1="380" y1="440" x2="380" y2="478" marker-end="url(#rex-arrow)"/>
<text class="arch-label" x="394" y="464">shared types · errors · constants</text>
<rect class="arch-box" x="40" y="480" width="680" height="86" rx="12"/>
<text class="arch-title" x="62" y="510">evm-lib</text>
<text class="arch-mono arch-muted" x="698" y="510" text-anchor="end">crates/lib</text>
<text class="arch-mono" x="62" y="536">Address · Transaction · BlockEnv · Account · Storage</text>
<text class="arch-mono arch-muted" x="62" y="556">EvmError · MAX_STACK_SIZE · gas constants</text>
<text class="arch-label" x="380" y="596" text-anchor="middle">primitive-types (U256) · tiny-keccak (KECCAK256) · num_enum (opcode decoding) · thiserror</text>
</svg>
</figure>

rex-evm is a Cargo workspace with three members:

```
rex-evm/
├── bin/
│   └── evm-cli/      # package `evm`: the `evm` command-line tool
└── crates/
    ├── core/         # package `evm-core`: the interpreter
    └── lib/          # package `evm-lib`: shared types, errors, constants
```

- **`evm-lib`** holds the primitives everything else agrees on: `Address` (a 160-bit `H160`), `Transaction`, `BlockEnv`, `Account` and its `Storage`, the `EvmError` enum, and constants like the 1,024-item stack limit and the gas schedule.
- **`evm-core`** is the interpreter: the `Evm` host, `CallFrame`, the stack and memory, the opcode enum, and the dispatch loop. It uses `tiny-keccak` for `KECCAK256` and `num_enum` to decode raw bytes into opcodes.
- **`evm`** (the CLI) is a thin shell. It parses arguments with `clap`, decodes hex with `hex`, builds a transaction and a default block environment, runs the interpreter and prints the result.

### Host state vs. frame state

The most important design decision is the split between state that lives for the whole transaction and state that belongs to one call.

The outer `Evm` owns the **host state**: `world_state` (a `HashMap<Address, Account>` of balances, nonces, code and storage), the `substate` (logs, self-destructed accounts and created contracts), the block environment and the transaction.

Every `CALL` or `CREATE` pushes a fresh **call frame** with its own stack, memory, program counter, gas budget and pre-computed set of valid jump destinations:

```rust
pub struct CallFrame {
    /// msg.sender, the address that initiated this call.
    pub caller: Address,
    /// The address whose storage is being modified (ADDRESS opcode).
    /// Equals code_address for CALL/CREATE but equals the parent's callee
    /// for DELEGATECALL / CALLCODE.
    pub callee: Address,
    /// The address whose code is currently executing.
    pub code_address: Address,
    pub code: Vec<u8>,
    pub calldata: Vec<u8>,
    pub value: U256,
    pub is_static: bool,
    pub depth: u16,
    pub gas_remaining: u64,
    pub stack: Stack,
    pub memory: Memory,
    pub pc: usize,
    pub return_data: Vec<u8>,
    pub valid_jumpdests: HashSet<usize>,
}
```

Modelling `DELEGATECALL` and `CALLCODE` correctly was one of the more interesting parts. They look like `CALL` but borrow the caller's identity, so `callee` (whose storage changes) and `code_address` (whose code runs) diverge. Splitting these into separate fields up front made the dispatch logic far cleaner.

### The dispatch loop

The interpreter is a single `match` over the opcode enum. It runs until the frame halts or the program counter falls off the end of the code:

```rust
pub fn execute_frame(&mut self, frame: &mut CallFrame) -> Result<ExecutionResult, EvmError> {
    use Opcodes::*;

    while frame.pc < frame.code.len() {
        let opcode_u8 = frame.code[frame.pc];
        let opcode = Opcodes::try_from(opcode_u8)
            .map_err(|_| EvmError::InvalidOpcode(opcode_u8))?;

        if self.trace {
            println!(
                "pc={:04} gas={:<10} depth={} stack={:<2} op={:?}",
                frame.pc, frame.gas_remaining, frame.depth,
                frame.stack.data.len(), opcode
            );
        }

        frame.gas_remaining = frame
            .gas_remaining
            .checked_sub(opcode.estimated_gas_cost())
            .ok_or(EvmError::OutOfGas)?;

        match opcode {
            STOP => return Ok(ExecutionResult { /* ... */ }),
            ADD | MUL | SUB | DIV | SDIV | MOD | SMOD => { /* ... */ },
            // ... every other opcode
        }

        frame.pc += 1;
    }

    // Ran off the end of code, treat as STOP.
    Ok(ExecutionResult { /* ... */ })
}
```

Each iteration does the same four things:

1. **Fetch and decode.** The byte at `pc` is converted to an `Opcodes` variant with `num_enum`'s `TryFromPrimitive`. Unknown bytes fail with `InvalidOpcode`.
2. **Trace.** With `--trace`, the frame's state is printed *before* the opcode runs, so if the next instruction fails you still see the exact state at the point of failure. That detail saved me a lot of time debugging gas underflows and bad jumps.
3. **Charge gas.** The opcode's cost is subtracted with `checked_sub`, so running out of gas is an error rather than an integer underflow.
4. **Execute.** The `match` arm does the work, and the program counter advances (past any `PUSH` immediate data).

### Jump destinations

A `JUMP` may only land on a `JUMPDEST` (`0x5B`) that's a real instruction, not a byte inside a `PUSH`'s data. When a frame is created, `compute_valid_jumpdests` scans the code once, skipping `PUSH1`-`PUSH32` immediates, and records every genuine `JUMPDEST` offset in a `HashSet`. `JUMP` and `JUMPI` then validate their target in constant time, and an invalid target halts with `InvalidJumpDestination`.

### Sub-calls, snapshots and reverts

Before running a child frame, `run_sub_call` and `run_create` clone the entire `world_state` and `substate`. If the child reverts, or fails with an error, both are restored from the snapshot, so a failed sub-call leaves no trace on its parent. If it succeeds, its changes stand. Call depth is capped at 1,024 frames.

Cloning the whole state is the simplest correct approach and perfectly fast at the scale rex-evm runs at. A production EVM would use a journal of changes instead, so a revert only undoes what actually changed.

### Halting

Halt reasons are modelled explicitly rather than baked into control flow, which keeps the dispatch loop honest about what kind of stop it just performed:

```rust
pub enum HaltReason {
    Stop,
    Return,
    Revert,
    SelfDestruct,
}
```

Anything exceptional is an `EvmError` instead: `InvalidOpcode`, `InvalidByteCode` (such as a `PUSH` whose data runs past the end of the code), `StackUnderflow`, `StackOverflow`, `OutOfGas`, `InvalidMemoryAccess`, `InvalidJumpDestination`, and so on.

## What It Supports

**Executed opcodes:**

- **Arithmetic:** `ADD` `MUL` `SUB` `DIV` `SDIV` `MOD` `SMOD` `ADDMOD` `MULMOD` `EXP` `SIGNEXTEND`
- **Comparison and bitwise:** `LT` `GT` `SLT` `SGT` `EQ` `ISZERO` `AND` `OR` `XOR` `NOT` `BYTE` `SHL` `SHR` `SAR`
- **Hashing:** `KECCAK256`
- **Stack:** `POP`, `PUSH0`-`PUSH32`, `DUP1`-`DUP16`, `SWAP1`-`SWAP16`
- **Memory and storage:** `MLOAD` `MSTORE` `MSTORE8` `MSIZE` `MCOPY` `SLOAD` `SSTORE`
- **Control flow:** `JUMP` `JUMPI` `JUMPDEST` `PC` `GAS` `STOP` `RETURN` `REVERT` `INVALID`
- **Environment:** `ADDRESS` `BALANCE` `ORIGIN` `CALLER` `CALLVALUE` `CALLDATALOAD` `CALLDATASIZE` `CALLDATACOPY` `CODESIZE` `CODECOPY` `GASPRICE` `EXTCODESIZE` `EXTCODECOPY` `EXTCODEHASH` `RETURNDATASIZE` `RETURNDATACOPY`
- **Block:** `BLOCKHASH` `COINBASE` `TIMESTAMP` `NUMBER` `GASLIMIT` `CHAINID` `SELFBALANCE` `BASEFEE`
- **Logging:** `LOG0`-`LOG4`
- **Calls and contracts:** `CALL` `CALLCODE` `DELEGATECALL` `STATICCALL` `CREATE` `CREATE2` `SELFDESTRUCT`

**Gas** uses a fixed cost per opcode, taken from the classic schedule: 3 for most stack and arithmetic operations, 8 for `JUMP`, 10 for `JUMPI` and `EXP`, 30 for `KECCAK256`, 800 for `SLOAD`, 20,000 for `SSTORE`, 375 for each `LOG`, and 5,000 for `SELFDESTRUCT`.

### Not implemented (yet)

rex-evm is a learning-scale interpreter, not a consensus client. Notable gaps compared with mainnet:

- **Dynamic gas.** No memory expansion cost, no per-word cost for copies, no warm/cold access pricing (EIP-2929), no `SSTORE` refunds, and no 63/64 rule for gas passed to sub-calls.
- **Precompiles** (`ecrecover`, `sha256` and friends) aren't implemented.
- **Newer opcodes** like `TLOAD`/`TSTORE`, `BLOBHASH`/`BLOBBASEFEE` and the EOF instructions are recognised by the decoder but not executed. They halt with `InvalidOpcode`.

## Usage Guide

The CLI has a single subcommand, `run`:

| Flag | What it does |
|---|---|
| `--code <hex>` | Bytecode as a hex string, with or without `0x` |
| `--file <path>` | Read bytecode from a file, as hex text or raw bytes |
| `--trace` | Print a line for every opcode before it runs |
| `--gas <limit>` | Gas limit for execution (default `1000000`) |

`--code` and `--file` are mutually exclusive, and one of them is required.

### 1. Run your first program

```sh
evm run --code 0x6001600201
```

```
Stack:    [0x3]
Return:   0x
Gas used: 9
Status:   STOP
```

The bytecode is three instructions:

| Bytes | Instruction | Stack after | Gas |
|---|---|---|---|
| `60 01` | `PUSH1 0x01` | `[1]` | 3 |
| `60 02` | `PUSH1 0x02` | `[2, 1]` | 3 |
| `01` | `ADD` | `[3]` | 3 |

The code then runs off the end, which counts as `STOP`. Reading the output:

- **Stack** is the final stack, top first, in hex.
- **Return** is the hex-encoded return data (empty for `STOP`).
- **Gas used** is the gas limit minus the gas remaining: 3 + 3 + 3 = 9.
- **Status** is why execution halted: `STOP`, `RETURN`, `REVERT` or `SELFDESTRUCT`, or an error message.

### 2. Return data from memory

```sh
evm run --code 0x602a60005260206000f3
```

| Bytes | Instruction | Effect |
|---|---|---|
| `60 2a` | `PUSH1 0x2a` | Push 42 |
| `60 00` | `PUSH1 0x00` | Push memory offset 0 |
| `52` | `MSTORE` | Store 42 as a 32-byte word at offset 0 |
| `60 20` | `PUSH1 0x20` | Push length 32 |
| `60 00` | `PUSH1 0x00` | Push offset 0 |
| `f3` | `RETURN` | Return memory[0..32] |

The status is `RETURN`, and the return data is the 32-byte word holding `0x2a`: 31 zero bytes followed by `2a`.

### 3. Trace execution

Add `--trace` to see every step:

```sh
evm run --code 0x6001600201 --trace
```

Each opcode prints one line before it executes, in the format:

```
pc=<offset> gas=<remaining> depth=<call depth> stack=<items> op=<opcode>
```

For the program above, the trace walks through `PUSH1` at `pc=0000` with 1,000,000 gas, `PUSH1` at `pc=0002` with 999,997, and `ADD` at `pc=0004` with 999,994 and two items on the stack, followed by the usual summary. Because each line is printed before the opcode is charged and run, the last line of a failing trace is always the instruction that failed.

### 4. Run bytecode from a file

`--file` accepts either hex text or raw bytes. Hex text can contain spaces and newlines and an optional `0x` prefix, which makes it easy to annotate longer programs:

```sh
printf '60 01\n60 02\n01\n' > add.hex
evm run --file add.hex
```

Anything that isn't valid hex text is treated as raw bytecode:

```sh
printf '\x60\x01\x60\x02\x01' > add.bin
evm run --file add.bin
```

Both print the same result as guide 1.

### 5. Set a gas limit

Use `--gas` to see how far a program gets on a budget:

```sh
evm run --code 0x6001600201 --gas 2
```

```
Stack:    []
Return:   0x
Gas used: 2
Status:   Out of gas
```

The first `PUSH1` costs 3, which is more than the limit, so execution halts immediately. When execution fails, the CLI reports the error as the status, an empty stack, and the whole gas limit as used.

### 6. Read the errors

Exceptional halts show up in the `Status` line. For example, jumping to an offset that isn't a `JUMPDEST`:

```sh
evm run --code 0x600456
```

`PUSH1 0x04` then `JUMP` targets offset 4, which doesn't exist, so the status is `Invalid jump destination: 4`. The other errors read the same way: `Stack underflow`, `Stack overflow`, `Invalid opcode: <byte>`, `Invalid byte code` and so on.

Execution errors are part of the program's result, so the CLI still exits with code `0`. Only problems with the input itself, like malformed hex or a missing file, print `error: ...` to stderr and exit with code `1`.

## Testing

The workspace has integration test suites for the interpreter (arithmetic, comparison and bitwise, control flow, gas, stack and memory, and whole programs such as a loop that sums 1 to 5) and for the CLI (hex parsing, files, tracing, flag conflicts and gas errors).

```sh
cargo test                                # everything
cargo test -p evm-core --test arithmetic  # one interpreter suite
cargo test -p evm --test cli              # the CLI tests
```

## What I Learned

Building rex-evm forced me to internalise things I'd previously only read about: how the call stack actually works under `DELEGATECALL`, why `JUMPDEST` validation has to be pre-computed, how revert semantics interact with state snapshots, and how gas is metered at the opcode level. None of it is mysterious once you've implemented it. It's a discipline of being honest about state and lifetimes, which Rust enforces by default.

It also reinforced something I keep coming back to: separating per-frame state from host state up front makes everything downstream simpler. Once `CallFrame` and `Substate` were properly partitioned, adding new opcodes became almost mechanical.

## Technologies Used

- **[Rust](https://rust-lang.org/)** (2024 edition) for the interpreter, type-driven opcode dispatch and zero-cost abstractions
- **[primitive-types](https://crates.io/crates/primitive-types)** for `U256` and `H160`
- **[tiny-keccak](https://crates.io/crates/tiny-keccak)** for `KECCAK256`
- **[num_enum](https://crates.io/crates/num_enum)** for decoding bytes into the opcode enum
- **[thiserror](https://crates.io/crates/thiserror)** for the `EvmError` type
- **[clap](https://docs.rs/clap/)** and **[hex](https://crates.io/crates/hex)** for the CLI

## Source Code

The full source is on GitHub at [github.com/Aliemeka/rex-evm](https://github.com/Aliemeka/rex-evm).
