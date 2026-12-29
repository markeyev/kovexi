export interface MicroDrillOption {
  id: string;
  label: string;
  code: string;
  feedback: string;
}

export interface MicroDrillSlot {
  id: string;
  stepNumber: number;
  title: string;
  prompt: string;
  /** Exact substring in starterFiles[activeFile] to replace */
  todoAnchor: string;
  options: MicroDrillOption[];
  correctOptionId: string;
}

export interface LevelMicroDrill {
  levelId: string;
  intro: string;
  slots: MicroDrillSlot[];
}

export function applyMicroDrillSelections(
  starterCode: string,
  drill: LevelMicroDrill,
  selections: Record<string, string>
): string {
  let result = starterCode;
  for (const slot of drill.slots) {
    const selectedId = selections[slot.id];
    const opt = slot.options.find((o) => o.id === selectedId);
    if (!opt) continue;
    const anchorIdx = result.indexOf(slot.todoAnchor);
    if (anchorIdx === -1) continue;
    const lineStart = result.lastIndexOf("\n", anchorIdx) + 1;
    const indent = result.slice(lineStart, anchorIdx).match(/^[ \t]*/)?.[0] ?? "";
    const indented = opt.code
      .split("\n")
      .map((line, i) => (i === 0 ? line : line.length > 0 ? `${indent}${line}` : ""))
      .join("\n");
    result = result.replace(slot.todoAnchor, indented);
  }
  return result;
}

export const BUILD_MICRO_DRILLS: LevelMicroDrill[] = [
  {
    levelId: "counter",
    intro:
      "Tap the right Solidity block for each TODO in Counter.sol — every tap updates the live contract and compiles directly in the EVM.",
    slots: [
      {
        id: "counter-ctor",
        stepNumber: 1,
        title: "Initialize Starting Count",
        prompt: "Set `count` inside `constructor(uint256 initialCount)`:",
        todoAnchor: "// TODO: initialize count to initialCount",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Hardcode zero",
            code: "count = 0;",
            feedback: "Ignores `initialCount`, breaking any deployment starting above 0.",
          },
          {
            id: "b",
            label: "Assign constructor param",
            code: "count = initialCount;",
            feedback: "Exact match — persists the caller's starting count in Slot 0.",
          },
          {
            id: "c",
            label: "Shadow with local variable",
            code: "uint256 count = initialCount;",
            feedback: "Creates a temporary local variable instead of updating state `count`.",
          },
        ],
      },
      {
        id: "counter-inc",
        stepNumber: 2,
        title: "Increment & Emit Event",
        prompt: "Update `count` first, then emit `CountChanged`:",
        todoAnchor: "// TODO: increment count by 1 and emit CountChanged",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Update then emit",
            code: "count += 1;\nemit CountChanged(count, msg.sender);",
            feedback: "Right order — logs the new incremented count and actor.",
          },
          {
            id: "b",
            label: "Emit before update",
            code: "emit CountChanged(count, msg.sender);\ncount += 1;",
            feedback: "Emits the stale old count before `count` changes!",
          },
          {
            id: "c",
            label: "Skip event",
            code: "count += 1;",
            feedback: "State updates, but indexers & grader event checks won't see `CountChanged`.",
          },
        ],
      },
      {
        id: "counter-dec",
        stepNumber: 3,
        title: "Guard Underflow with Custom Error",
        prompt: "Revert `Underflow()` when `count == 0`, else decrement and emit:",
        todoAnchor:
          "// TODO: revert Underflow() if count == 0, else decrement by 1 and emit CountChanged",
        correctOptionId: "c",
        options: [
          {
            id: "a",
            label: "String require message",
            code: 'require(count > 0, "Underflow");\ncount -= 1;\nemit CountChanged(count, msg.sender);',
            feedback: "Uses `Error(string)` instead of the typed 4-byte `Underflow()` custom error.",
          },
          {
            id: "b",
            label: "No guard (auto panic)",
            code: "count -= 1;\nemit CountChanged(count, msg.sender);",
            feedback: "Solidity 0.8 throws generic `Panic(0x11)` instead of `Underflow()`.",
          },
          {
            id: "c",
            label: "Custom error guard",
            code: "if (count == 0) revert Underflow();\ncount -= 1;\nemit CountChanged(count, msg.sender);",
            feedback: "Clean & gas-efficient — throws the exact `Underflow()` selector.",
          },
        ],
      },
      {
        id: "counter-add",
        stepNumber: 4,
        title: "Add Parameterized Value",
        prompt: "Add `value` to `count` and emit `CountChanged`:",
        todoAnchor: "// TODO: add value to count and emit CountChanged",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Overwrite instead of add",
            code: "count = value;\nemit CountChanged(count, msg.sender);",
            feedback: "Replaces `count` instead of adding `value` to it.",
          },
          {
            id: "b",
            label: "Add & emit",
            code: "count += value;\nemit CountChanged(count, msg.sender);",
            feedback: "Perfect — Solidity 0.8 checked math guards overflow automatically.",
          },
          {
            id: "c",
            label: "Missing event log",
            code: "count += value;",
            feedback: "Forgets to emit `CountChanged(count, msg.sender)`.",
          },
        ],
      },
    ],
  },
  {
    levelId: "ether-vault",
    intro:
      "Assemble payable ETH handling, Checks-Effects-Interactions (CEI) withdrawals, and an owner-only pause switch.",
    slots: [
      {
        id: "vault-deposit",
        stepNumber: 1,
        title: "Validated Payable Deposit",
        prompt: "Reject paused or zero-value calls, credit sender, and emit `Deposited`:",
        todoAnchor:
          "// TODO: revert ContractPaused if paused, ZeroAmount if msg.value == 0,\n        // update balances[msg.sender] and emit Deposited",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Checks + credit + emit",
            code: "if (paused) revert ContractPaused();\nif (msg.value == 0) revert ZeroAmount();\nbalances[msg.sender] += msg.value;\nemit Deposited(msg.sender, msg.value);",
            feedback: "Exact match — rejects bad calls early and records `msg.value` safely.",
          },
          {
            id: "b",
            label: "Overwrite balance",
            code: "if (paused) revert ContractPaused();\nif (msg.value == 0) revert ZeroAmount();\nbalances[msg.sender] = msg.value;\nemit Deposited(msg.sender, msg.value);",
            feedback: "Overwrites previous deposits instead of adding with `+=`!",
          },
          {
            id: "c",
            label: "Skip pause check",
            code: "if (msg.value == 0) revert ZeroAmount();\nbalances[msg.sender] += msg.value;\nemit Deposited(msg.sender, msg.value);",
            feedback: "Allows deposits even when the emergency pause switch is active.",
          },
        ],
      },
      {
        id: "vault-withdraw",
        stepNumber: 2,
        title: "CEI-Safe Withdrawal",
        prompt: "Subtract balance BEFORE sending ETH via `.call{value: amount}(\"\")`:",
        todoAnchor:
          "// TODO: check balance, subtract balance BEFORE external .call (CEI), emit Withdrawn",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Call before update (vulnerable!)",
            code: 'uint256 bal = balances[msg.sender];\nif (bal < amount) revert InsufficientBalance();\n(bool ok, ) = msg.sender.call{value: amount}("");\nif (!ok) revert TransferFailed();\nbalances[msg.sender] = bal - amount;\nemit Withdrawn(msg.sender, amount);',
            feedback: "Classic reentrancy bug! Attacker can re-enter while `balances` is unchanged.",
          },
          {
            id: "b",
            label: "Checks → Effects → Interactions",
            code: 'uint256 bal = balances[msg.sender];\nif (bal < amount) revert InsufficientBalance();\nbalances[msg.sender] = bal - amount;\n(bool ok, ) = msg.sender.call{value: amount}("");\nif (!ok) revert TransferFailed();\nemit Withdrawn(msg.sender, amount);',
            feedback: "Textbook CEI — balance is deducted before the external call.",
          },
          {
            id: "c",
            label: "Legacy 2,300-gas transfer",
            code: "uint256 bal = balances[msg.sender];\nif (bal < amount) revert InsufficientBalance();\nbalances[msg.sender] = bal - amount;\npayable(msg.sender).transfer(amount);\nemit Withdrawn(msg.sender, amount);",
            feedback: "`.transfer()` caps gas at 2,300 and breaks Safe/smart-contract wallets.",
          },
        ],
      },
      {
        id: "vault-pause",
        stepNumber: 3,
        title: "Owner-Only Pause Toggle",
        prompt: "Restrict `setPaused` strictly to `owner`:",
        todoAnchor: "// TODO: only owner may toggle paused",
        correctOptionId: "c",
        options: [
          {
            id: "a",
            label: "tx.origin phishing bug",
            code: "if (tx.origin != owner) revert Unauthorized();\npaused = _paused;",
            feedback: "Never use `tx.origin` for auth — malicious intermediary contracts bypass it.",
          },
          {
            id: "b",
            label: "No authorization check",
            code: "paused = _paused;",
            feedback: "Anyone could freeze deposits on your protocol!",
          },
          {
            id: "c",
            label: "Check msg.sender == owner",
            code: "if (msg.sender != owner) revert Unauthorized();\npaused = _paused;",
            feedback: "Safe — only the immutable deployer owner can toggle `paused`.",
          },
        ],
      },
    ],
  },
  {
    levelId: "custom-erc20",
    intro:
      "Compose OpenZeppelin ERC-20 + Ownable while strictly defending the `MAX_SUPPLY` invariant.",
    slots: [
      {
        id: "erc20-ctor",
        stepNumber: 1,
        title: "Enforce Cap at Deploy",
        prompt: "Verify `initialSupply <= MAX_SUPPLY` and mint to `msg.sender`:",
        todoAnchor:
          "// TODO: check initialSupply <= MAX_SUPPLY and _mint to msg.sender",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Mint without cap check",
            code: "_mint(msg.sender, initialSupply);",
            feedback: "Lets deployment violate the `totalSupply() <= MAX_SUPPLY` invariant!",
          },
          {
            id: "b",
            label: "Check cap then _mint",
            code: "if (initialSupply > MAX_SUPPLY) revert ExceedsMaxSupply();\n_mint(msg.sender, initialSupply);",
            feedback: "Solid — enforces `MAX_SUPPLY` from block 0.",
          },
          {
            id: "c",
            label: "Wrong comparison sign",
            code: "if (initialSupply >= MAX_SUPPLY) revert ExceedsMaxSupply();\n_mint(msg.sender, initialSupply);",
            feedback: "Blocks deploying exactly `MAX_SUPPLY` tokens.",
          },
        ],
      },
      {
        id: "erc20-mint",
        stepNumber: 2,
        title: "Supply-Capped Mint",
        prompt: "Ensure `totalSupply() + amount` never exceeds `MAX_SUPPLY`:",
        todoAnchor:
          "// TODO: enforce totalSupply() + amount <= MAX_SUPPLY and _mint",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Check totalSupply() + amount",
            code: "if (totalSupply() + amount > MAX_SUPPLY) revert ExceedsMaxSupply();\n_mint(to, amount);",
            feedback: "Correct — preserves the global supply cap across multiple mints.",
          },
          {
            id: "b",
            label: "Check only amount",
            code: "if (amount > MAX_SUPPLY) revert ExceedsMaxSupply();\n_mint(to, amount);",
            feedback: "Bypass bug! Calling `mint` twice with 600k exceeds `1_000_000`.",
          },
          {
            id: "c",
            label: "Mint to msg.sender instead of to",
            code: "if (totalSupply() + amount > MAX_SUPPLY) revert ExceedsMaxSupply();\n_mint(msg.sender, amount);",
            feedback: "Ignores the requested recipient `to`!",
          },
        ],
      },
      {
        id: "erc20-burn",
        stepNumber: 3,
        title: "Self-Service Burn",
        prompt: "Let callers burn only their own tokens:",
        todoAnchor: "// TODO: allow caller to burn their own tokens",
        correctOptionId: "c",
        options: [
          {
            id: "a",
            label: "Burn from owner()",
            code: "_burn(owner(), amount);",
            feedback: "Lets any user destroy the contract owner's tokens!",
          },
          {
            id: "b",
            label: "Transfer to zero address",
            code: "_transfer(msg.sender, address(0), amount);",
            feedback: "OpenZeppelin `ERC20._transfer` reverts on `address(0)`!",
          },
          {
            id: "c",
            label: "Call _burn(msg.sender, amount)",
            code: "_burn(msg.sender, amount);",
            feedback: "Clean — checks balance, decreases `totalSupply`, and emits `Transfer(sender, 0x0, amt)`.",
          },
        ],
      },
    ],
  },
  {
    levelId: "crowdfund",
    intro:
      "Build a multi-campaign time-locked escrow with storage pointers, exact `c.pledged` accounting, and pull-over-push refunds.",
    slots: [
      {
        id: "cf-launch",
        stepNumber: 1,
        title: "Launch Campaign",
        prompt: "Validate params, assign `id = nextId++`, save `Campaign`, emit `Launched`:",
        todoAnchor:
          "// TODO: validate goal > 0 and duration > 0, store Campaign, emit Launched",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Post-increment ID & save",
            code: 'require(goal > 0 && duration > 0, "Invalid params");\nid = nextId++;\nuint256 endAt = block.timestamp + duration;\ncampaigns[id] = Campaign({\n    creator: msg.sender,\n    goal: goal,\n    pledged: 0,\n    endAt: endAt,\n    claimed: false\n});\nemit Launched(id, msg.sender, goal, endAt);',
            feedback: "Starts campaign IDs cleanly at `0` with immutable `endAt`.",
          },
          {
            id: "b",
            label: "Pre-increment ID bug",
            code: 'require(goal > 0 && duration > 0, "Invalid params");\nid = ++nextId;\nuint256 endAt = block.timestamp + duration;\ncampaigns[id] = Campaign({\n    creator: msg.sender,\n    goal: goal,\n    pledged: 0,\n    endAt: endAt,\n    claimed: false\n});\nemit Launched(id, msg.sender, goal, endAt);',
            feedback: "Skips ID `0`, mismatching tests that read `campaigns[0]`.",
          },
          {
            id: "c",
            label: "Use block.number instead of timestamp",
            code: 'require(goal > 0 && duration > 0, "Invalid params");\nid = nextId++;\nuint256 endAt = block.number + duration;\ncampaigns[id] = Campaign({\n    creator: msg.sender,\n    goal: goal,\n    pledged: 0,\n    endAt: endAt,\n    claimed: false\n});\nemit Launched(id, msg.sender, goal, endAt);',
            feedback: "Breaks across L1/L2s with different block times; always use `block.timestamp`.",
          },
        ],
      },
      {
        id: "cf-pledge",
        stepNumber: 2,
        title: "Record Backer Pledge",
        prompt: "Mutate `campaigns[id]` using a `storage` pointer while deadline is open:",
        todoAnchor:
          "// TODO: require block.timestamp <= endAt and msg.value > 0, record pledge",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Memory copy bug",
            code: 'Campaign memory c = campaigns[id];\nrequire(c.creator != address(0), "Not found");\nrequire(block.timestamp <= c.endAt, "Ended");\nrequire(msg.value > 0, "Zero pledge");\nc.pledged += msg.value;\npledgedAmount[id][msg.sender] += msg.value;\nemit Pledged(id, msg.sender, msg.value);',
            feedback: "`memory` only edits a copy — `c.pledged` stays `0` on-chain!",
          },
          {
            id: "b",
            label: "Storage pointer + track backer",
            code: 'Campaign storage c = campaigns[id];\nrequire(c.creator != address(0), "Not found");\nrequire(block.timestamp <= c.endAt, "Ended");\nrequire(msg.value > 0, "Zero pledge");\nc.pledged += msg.value;\npledgedAmount[id][msg.sender] += msg.value;\nemit Pledged(id, msg.sender, msg.value);',
            feedback: "Exact match — persists both total `pledged` and per-backer balance.",
          },
          {
            id: "c",
            label: "Allow pledges after endAt",
            code: 'Campaign storage c = campaigns[id];\nrequire(c.creator != address(0), "Not found");\nrequire(msg.value > 0, "Zero pledge");\nc.pledged += msg.value;\npledgedAmount[id][msg.sender] += msg.value;\nemit Pledged(id, msg.sender, msg.value);',
            feedback: "Missing `block.timestamp <= c.endAt` lets users pledge after expiration.",
          },
        ],
      },
      {
        id: "cf-claim",
        stepNumber: 3,
        title: "Creator Claim (Goal Met)",
        prompt: "Mark `claimed = true` first and transfer ONLY `c.pledged`:",
        todoAnchor:
          "// TODO: only creator, after endAt, pledged >= goal, not claimed; CEI transfer",
        correctOptionId: "c",
        options: [
          {
            id: "a",
            label: "Sends entire contract balance",
            code: 'Campaign storage c = campaigns[id];\nrequire(msg.sender == c.creator, "Not creator");\nrequire(block.timestamp > c.endAt, "Not ended");\nrequire(c.pledged >= c.goal, "Goal not met");\nrequire(!c.claimed, "Already claimed");\nc.claimed = true;\n(bool ok, ) = c.creator.call{value: address(this).balance}("");\nrequire(ok, "Transfer failed");\nemit Claimed(id, c.pledged);',
            feedback: "Critical bug! Steals ETH belonging to other active campaigns.",
          },
          {
            id: "b",
            label: "Missing !c.claimed guard",
            code: 'Campaign storage c = campaigns[id];\nrequire(msg.sender == c.creator, "Not creator");\nrequire(block.timestamp > c.endAt, "Not ended");\nrequire(c.pledged >= c.goal, "Goal not met");\nc.claimed = true;\n(bool ok, ) = c.creator.call{value: c.pledged}("");\nrequire(ok, "Transfer failed");\nemit Claimed(id, c.pledged);',
            feedback: "Creator could call `claim(id)` repeatedly and drain the escrow!",
          },
          {
            id: "c",
            label: "Exact CEI claim of c.pledged",
            code: 'Campaign storage c = campaigns[id];\nrequire(msg.sender == c.creator, "Not creator");\nrequire(block.timestamp > c.endAt, "Not ended");\nrequire(c.pledged >= c.goal, "Goal not met");\nrequire(!c.claimed, "Already claimed");\nc.claimed = true;\n(bool ok, ) = c.creator.call{value: c.pledged}("");\nrequire(ok, "Transfer failed");\nemit Claimed(id, c.pledged);',
            feedback: "Safe — checks all 4 guards, marks `claimed`, sends strictly `c.pledged`.",
          },
        ],
      },
      {
        id: "cf-refund",
        stepNumber: 4,
        title: "Pull-Over-Push Refund",
        prompt: "Zero `pledgedAmount[id][msg.sender]` BEFORE transferring `bal`:",
        todoAnchor:
          "// TODO: after endAt, pledged < goal, caller has pledgedAmount > 0; CEI refund",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Zero balance then transfer",
            code: 'Campaign storage c = campaigns[id];\nrequire(block.timestamp > c.endAt, "Not ended");\nrequire(c.pledged < c.goal, "Goal was met");\nuint256 bal = pledgedAmount[id][msg.sender];\nrequire(bal > 0, "Nothing to refund");\npledgedAmount[id][msg.sender] = 0;\n(bool ok, ) = msg.sender.call{value: bal}("");\nrequire(ok, "Refund failed");\nemit Refunded(id, msg.sender, bal);',
            feedback: "Textbook CEI pull-refund — impossible to double-claim.",
          },
          {
            id: "b",
            label: "Forgets to reset pledgedAmount",
            code: 'Campaign storage c = campaigns[id];\nrequire(block.timestamp > c.endAt, "Not ended");\nrequire(c.pledged < c.goal, "Goal was met");\nuint256 bal = pledgedAmount[id][msg.sender];\nrequire(bal > 0, "Nothing to refund");\n(bool ok, ) = msg.sender.call{value: bal}("");\nrequire(ok, "Refund failed");\nemit Refunded(id, msg.sender, bal);',
            feedback: "Allows calling `refund(id)` infinitely until the contract is drained!",
          },
          {
            id: "c",
            label: "Allows refund even if goal was met",
            code: 'Campaign storage c = campaigns[id];\nrequire(block.timestamp > c.endAt, "Not ended");\nuint256 bal = pledgedAmount[id][msg.sender];\nrequire(bal > 0, "Nothing to refund");\npledgedAmount[id][msg.sender] = 0;\n(bool ok, ) = msg.sender.call{value: bal}("");\nrequire(ok, "Refund failed");\nemit Refunded(id, msg.sender, bal);',
            feedback: "Missing `c.pledged < c.goal` lets backers steal funds from successful campaigns!",
          },
        ],
      },
    ],
  },
  {
    levelId: "multisig-wallet",
    intro:
      "Assemble M-of-N treasury governance with double-vote prevention, revocations, and reentrancy-safe execution.",
    slots: [
      {
        id: "ms-submit",
        stepNumber: 1,
        title: "Queue Proposal",
        prompt: "Push a new `Transaction` starting at `0` confirmations:",
        todoAnchor:
          "// TODO: push Transaction to transactions array and emit SubmitTransaction",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Auto-set executed: true",
            code: "txIndex = transactions.length;\ntransactions.push(Transaction({\n    to: _to, value: _value, data: _data, executed: true, numConfirmations: 0\n}));\nemit SubmitTransaction(msg.sender, txIndex, _to, _value);",
            feedback: "Marks the proposal already executed before anyone confirms!",
          },
          {
            id: "b",
            label: "Queue unconfirmed tx",
            code: "txIndex = transactions.length;\ntransactions.push(Transaction({\n    to: _to, value: _value, data: _data, executed: false, numConfirmations: 0\n}));\nemit SubmitTransaction(msg.sender, txIndex, _to, _value);",
            feedback: "Right — queues proposal cleanly at `txIndex`.",
          },
          {
            id: "c",
            label: "Missing SubmitTransaction event",
            code: "txIndex = transactions.length;\ntransactions.push(Transaction({\n    to: _to, value: _value, data: _data, executed: false, numConfirmations: 0\n}));",
            feedback: "Off-chain multisig UIs rely on `SubmitTransaction` to display pending proposals.",
          },
        ],
      },
      {
        id: "ms-confirm",
        stepNumber: 2,
        title: "Confirm Without Double-Voting",
        prompt: "Block duplicate approvals from the same owner:",
        todoAnchor:
          "// TODO: verify exists, not executed, not already confirmed by msg.sender; increment numConfirmations",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Check !isConfirmed & increment",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nrequire(!isConfirmed[_txIndex][msg.sender], "Already confirmed");\nisConfirmed[_txIndex][msg.sender] = true;\ntransaction.numConfirmations += 1;\nemit ConfirmTransaction(msg.sender, _txIndex);',
            feedback: "Exact — each owner gets strictly 1 vote per transaction.",
          },
          {
            id: "b",
            label: "Skip !isConfirmed check",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nisConfirmed[_txIndex][msg.sender] = true;\ntransaction.numConfirmations += 1;\nemit ConfirmTransaction(msg.sender, _txIndex);',
            feedback: "Critical bug! A single compromised owner can confirm M times alone.",
          },
          {
            id: "c",
            label: "Use memory struct",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction memory transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nrequire(!isConfirmed[_txIndex][msg.sender], "Already confirmed");\nisConfirmed[_txIndex][msg.sender] = true;\ntransaction.numConfirmations += 1;\nemit ConfirmTransaction(msg.sender, _txIndex);',
            feedback: "`numConfirmations` won't persist because it mutates a `memory` copy!",
          },
        ],
      },
      {
        id: "ms-revoke",
        stepNumber: 3,
        title: "Revoke Confirmation",
        prompt: "Let an owner safely retract an unexecuted confirmation:",
        todoAnchor:
          "// TODO: verify exists, not executed, confirmed by msg.sender; decrement numConfirmations",
        correctOptionId: "c",
        options: [
          {
            id: "a",
            label: "Skip !executed guard",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(isConfirmed[_txIndex][msg.sender], "Not confirmed");\nisConfirmed[_txIndex][msg.sender] = false;\ntransaction.numConfirmations -= 1;\nemit RevokeConfirmation(msg.sender, _txIndex);',
            feedback: "Lets owners alter vote counts after the tx already executed.",
          },
          {
            id: "b",
            label: "Leave isConfirmed true",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nrequire(isConfirmed[_txIndex][msg.sender], "Not confirmed");\ntransaction.numConfirmations -= 1;\nemit RevokeConfirmation(msg.sender, _txIndex);',
            feedback: "Allows calling `revokeConfirmation` again to decrement below zero.",
          },
          {
            id: "c",
            label: "Verify, flip false & decrement",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nrequire(isConfirmed[_txIndex][msg.sender], "Not confirmed");\nisConfirmed[_txIndex][msg.sender] = false;\ntransaction.numConfirmations -= 1;\nemit RevokeConfirmation(msg.sender, _txIndex);',
            feedback: "Clean — mirrors `confirmTransaction` safely.",
          },
        ],
      },
      {
        id: "ms-exec",
        stepNumber: 4,
        title: "Execute With M-of-N Threshold",
        prompt: "Enforce threshold and mark `executed = true` BEFORE `.call`:",
        todoAnchor:
          "// TODO: verify numConfirmations >= required, mark executed = true BEFORE low-level call",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Mark executed AFTER call",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nrequire(transaction.numConfirmations >= required, "Not enough confirmations");\n(bool ok, ) = transaction.to.call{value: transaction.value}(transaction.data);\nrequire(ok, "Execution failed");\ntransaction.executed = true;\nemit ExecuteTransaction(msg.sender, _txIndex);',
            feedback: "Reentrancy window! Target contract can re-enter `executeTransaction`.",
          },
          {
            id: "b",
            label: "CEI mark executed first",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\nrequire(transaction.numConfirmations >= required, "Not enough confirmations");\ntransaction.executed = true;\n(bool ok, ) = transaction.to.call{value: transaction.value}(transaction.data);\nrequire(ok, "Execution failed");\nemit ExecuteTransaction(msg.sender, _txIndex);',
            feedback: "Textbook multisig execution — safe against reentrancy.",
          },
          {
            id: "c",
            label: "Skip threshold check",
            code: 'require(_txIndex < transactions.length, "Tx does not exist");\nTransaction storage transaction = transactions[_txIndex];\nrequire(!transaction.executed, "Already executed");\ntransaction.executed = true;\n(bool ok, ) = transaction.to.call{value: transaction.value}(transaction.data);\nrequire(ok, "Execution failed");\nemit ExecuteTransaction(msg.sender, _txIndex);',
            feedback: "Bypasses M-of-N consensus completely!",
          },
        ],
      },
    ],
  },
  {
    levelId: "mini-amm",
    intro:
      "Assemble constant-product `x*y=k` liquidity math, pro-rata LP burns, and 0.3%-fee slippage-guarded swaps.",
    slots: [
      {
        id: "amm-add",
        stepNumber: 1,
        title: "Add Liquidity (sqrt / min)",
        prompt: "Pull both tokens, mint `Math.sqrt` first or `Math.min` thereafter:",
        todoAnchor:
          "// TODO: transferFrom token0 & token1, compute mintedShares, update reserves & shares",
        correctOptionId: "a",
        options: [
          {
            id: "a",
            label: "Use Math.sqrt then Math.min",
            code: 'require(amount0 > 0 && amount1 > 0, "Zero amounts");\nrequire(token0.transferFrom(msg.sender, address(this), amount0), "T0 transfer failed");\nrequire(token1.transferFrom(msg.sender, address(this), amount1), "T1 transfer failed");\nif (totalShares == 0) {\n    mintedShares = Math.sqrt(amount0 * amount1);\n} else {\n    uint256 s0 = (amount0 * totalShares) / reserve0;\n    uint256 s1 = (amount1 * totalShares) / reserve1;\n    mintedShares = Math.min(s0, s1);\n}\nif (mintedShares == 0) revert InsufficientLiquidity();\nshares[msg.sender] += mintedShares;\ntotalShares += mintedShares;\nreserve0 += amount0;\nreserve1 += amount1;\nemit LiquidityAdded(msg.sender, amount0, amount1, mintedShares);',
            feedback: "Exact Uniswap V2-style LP minting math.",
          },
          {
            id: "b",
            label: "Use Math.max bug",
            code: 'require(amount0 > 0 && amount1 > 0, "Zero amounts");\nrequire(token0.transferFrom(msg.sender, address(this), amount0), "T0 transfer failed");\nrequire(token1.transferFrom(msg.sender, address(this), amount1), "T1 transfer failed");\nif (totalShares == 0) {\n    mintedShares = Math.sqrt(amount0 * amount1);\n} else {\n    uint256 s0 = (amount0 * totalShares) / reserve0;\n    uint256 s1 = (amount1 * totalShares) / reserve1;\n    mintedShares = Math.max(s0, s1);\n}\nif (mintedShares == 0) revert InsufficientLiquidity();\nshares[msg.sender] += mintedShares;\ntotalShares += mintedShares;\nreserve0 += amount0;\nreserve1 += amount1;\nemit LiquidityAdded(msg.sender, amount0, amount1, mintedShares);',
            feedback: "`Math.max` lets an imbalanced deposit steal value from existing LPs!",
          },
          {
            id: "c",
            label: "Skip reserve updates",
            code: 'require(amount0 > 0 && amount1 > 0, "Zero amounts");\nrequire(token0.transferFrom(msg.sender, address(this), amount0), "T0 transfer failed");\nrequire(token1.transferFrom(msg.sender, address(this), amount1), "T1 transfer failed");\nmintedShares = Math.sqrt(amount0 * amount1);\nshares[msg.sender] += mintedShares;\ntotalShares += mintedShares;\nemit LiquidityAdded(msg.sender, amount0, amount1, mintedShares);',
            feedback: "Leaves `reserve0` and `reserve1` stuck at `0`, breaking swaps!",
          },
        ],
      },
      {
        id: "amm-remove",
        stepNumber: 2,
        title: "Remove Liquidity Pro-Rata",
        prompt: "Compute pro-rata payouts BEFORE subtracting `totalShares`:",
        todoAnchor:
          "// TODO: burn shareAmount, compute pro-rata token0 & token1, update reserves, transfer out",
        correctOptionId: "c",
        options: [
          {
            id: "a",
            label: "Burn totalShares before math",
            code: 'require(shareAmount > 0 && shares[msg.sender] >= shareAmount, "Invalid shares");\nshares[msg.sender] -= shareAmount;\ntotalShares -= shareAmount;\namount0 = (shareAmount * reserve0) / totalShares;\namount1 = (shareAmount * reserve1) / totalShares;\nreserve0 -= amount0;\nreserve1 -= amount1;\nrequire(token0.transfer(msg.sender, amount0), "T0 transfer failed");\nrequire(token1.transfer(msg.sender, amount1), "T1 transfer failed");\nemit LiquidityRemoved(msg.sender, amount0, amount1, shareAmount);',
            feedback: "Divides by the shrunken `totalShares` — causes division by zero for the last LP!",
          },
          {
            id: "b",
            label: "Skip share balance check",
            code: 'amount0 = (shareAmount * reserve0) / totalShares;\namount1 = (shareAmount * reserve1) / totalShares;\nreserve0 -= amount0;\nreserve1 -= amount1;\nrequire(token0.transfer(msg.sender, amount0), "T0 transfer failed");\nrequire(token1.transfer(msg.sender, amount1), "T1 transfer failed");\nemit LiquidityRemoved(msg.sender, amount0, amount1, shareAmount);',
            feedback: "Lets anyone withdraw pool liquidity without burning LP shares!",
          },
          {
            id: "c",
            label: "Compute first, burn, then send",
            code: 'require(shareAmount > 0 && shares[msg.sender] >= shareAmount, "Invalid shares");\namount0 = (shareAmount * reserve0) / totalShares;\namount1 = (shareAmount * reserve1) / totalShares;\nif (amount0 == 0 || amount1 == 0) revert InsufficientLiquidity();\nshares[msg.sender] -= shareAmount;\ntotalShares -= shareAmount;\nreserve0 -= amount0;\nreserve1 -= amount1;\nrequire(token0.transfer(msg.sender, amount0), "T0 transfer failed");\nrequire(token1.transfer(msg.sender, amount1), "T1 transfer failed");\nemit LiquidityRemoved(msg.sender, amount0, amount1, shareAmount);',
            feedback: "Exact — accurate pro-rata exit and CEI state updates.",
          },
        ],
      },
      {
        id: "amm-swap",
        stepNumber: 3,
        title: "0.3% Fee Constant-Product Swap",
        prompt: "Multiply before dividing (`997/1000`), enforce `minAmountOut`, sync full `amountIn`:",
        todoAnchor:
          "// TODO: validate tokenIn, compute 0.3% fee constant-product output, enforce minAmountOut, update reserves",
        correctOptionId: "b",
        options: [
          {
            id: "a",
            label: "Divide before multiply bug",
            code: 'if (tokenIn != address(token0) && tokenIn != address(token1)) revert InvalidToken();\nrequire(amountIn > 0, "Zero amountIn");\nbool isToken0 = tokenIn == address(token0);\n(IERC20 inTok, IERC20 outTok, uint256 resIn, uint256 resOut) = isToken0 ? (token0, token1, reserve0, reserve1) : (token1, token0, reserve1, reserve0);\nrequire(inTok.transferFrom(msg.sender, address(this), amountIn), "In transfer failed");\nuint256 amountInWithFee = (amountIn / 1000) * 997;\namountOut = (resOut * amountInWithFee) / (resIn + amountInWithFee);\nif (amountOut < minAmountOut) revert SlippageExceeded();\nif (isToken0) { reserve0 = resIn + amountIn; reserve1 = resOut - amountOut; } else { reserve1 = resIn + amountIn; reserve0 = resOut - amountOut; }\nrequire(outTok.transfer(msg.sender, amountOut), "Out transfer failed");\nemit Swapped(msg.sender, tokenIn, amountIn, amountOut);',
            feedback: "`(amountIn / 1000) * 997` truncates small swaps straight to zero!",
          },
          {
            id: "b",
            label: "Full-precision 997/1000 + slippage guard",
            code: 'if (tokenIn != address(token0) && tokenIn != address(token1)) revert InvalidToken();\nrequire(amountIn > 0, "Zero amountIn");\nbool isToken0 = tokenIn == address(token0);\n(IERC20 inTok, IERC20 outTok, uint256 resIn, uint256 resOut) = isToken0 ? (token0, token1, reserve0, reserve1) : (token1, token0, reserve1, reserve0);\nrequire(inTok.transferFrom(msg.sender, address(this), amountIn), "In transfer failed");\nuint256 amountInWithFee = amountIn * 997;\namountOut = (resOut * amountInWithFee) / (resIn * 1000 + amountInWithFee);\nif (amountOut < minAmountOut) revert SlippageExceeded();\nif (isToken0) { reserve0 = resIn + amountIn; reserve1 = resOut - amountOut; } else { reserve1 = resIn + amountIn; reserve0 = resOut - amountOut; }\nrequire(outTok.transfer(msg.sender, amountOut), "Out transfer failed");\nemit Swapped(msg.sender, tokenIn, amountIn, amountOut);',
            feedback: "Spot-on — preserves precision, protects slippage, and keeps LP fees in reserves.",
          },
          {
            id: "c",
            label: "Missing slippage guard",
            code: 'if (tokenIn != address(token0) && tokenIn != address(token1)) revert InvalidToken();\nrequire(amountIn > 0, "Zero amountIn");\nbool isToken0 = tokenIn == address(token0);\n(IERC20 inTok, IERC20 outTok, uint256 resIn, uint256 resOut) = isToken0 ? (token0, token1, reserve0, reserve1) : (token1, token0, reserve1, reserve0);\nrequire(inTok.transferFrom(msg.sender, address(this), amountIn), "In transfer failed");\nuint256 amountInWithFee = amountIn * 997;\namountOut = (resOut * amountInWithFee) / (resIn * 1000 + amountInWithFee);\nif (isToken0) { reserve0 = resIn + amountIn; reserve1 = resOut - amountOut; } else { reserve1 = resIn + amountIn; reserve0 = resOut - amountOut; }\nrequire(outTok.transfer(msg.sender, amountOut), "Out transfer failed");\nemit Swapped(msg.sender, tokenIn, amountIn, amountOut);',
            feedback: "Missing `minAmountOut` leaves traders open to 100% sandwich extraction!",
          },
        ],
      },
    ],
  },
];

export function getMicroDrillForLevel(levelId: string): LevelMicroDrill | undefined {
  return BUILD_MICRO_DRILLS.find((d) => d.levelId === levelId);
}
