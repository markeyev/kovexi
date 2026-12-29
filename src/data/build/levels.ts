export interface BuildStep {
  title: string;
  concept: string;
  instruction: string;
  codeExample?: string;
  commonMistake: string;
  hint: string;
}

export interface BuildLevel {
  id: string;
  number: number;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  contractName: string;
  activeFile: string;
  summary: string;
  xpReward: number;
  steps: BuildStep[];
  starterFiles: Record<string, string>;
  solutionFiles: Record<string, string>;
}

export const BUILD_LEVELS: BuildLevel[] = [
  {
    id: "counter",
    number: 1,
    title: "Counter & Custom Errors",
    difficulty: "Beginner",
    contractName: "Counter",
    activeFile: "Counter.sol",
    summary:
      "Master persistent state variables, constructors, gas-efficient custom errors, and indexed event logs.",
    xpReward: 250,
    steps: [
      {
        title: "Constructor Initialization",
        concept:
          "A `constructor` runs **exactly once** when the contract is deployed to the blockchain. It sets initial state before any user can call functions—ideal for `immutable` values like `owner` and starting counters.",
        instruction:
          "Inside `constructor(uint256 initialCount)`, assign `count = initialCount;` right after `owner = msg.sender;`.",
        codeExample: `constructor(uint256 initialCount) {
    owner = msg.sender;
    count = initialCount;
}`,
        commonMistake:
          "Forgetting to assign `count = initialCount;` leaves `count` at its default `0`, breaking deployments that start at `5`.",
        hint: "Add `count = initialCount;` inside the constructor body.",
      },
      {
        title: "State Mutation & Indexed Events",
        concept:
          "Writing `count += 1;` performs an `SSTORE` that persists on-chain. Emitting `CountChanged(count, msg.sender)` writes a cheap searchable receipt log for wallets and UIs.",
        instruction:
          "In `increment()`, add `1` to `count` and emit `CountChanged(count, msg.sender)`.",
        codeExample: `count += 1;
emit CountChanged(count, msg.sender);`,
        commonMistake:
          "Emitting `CountChanged` *before* updating `count` logs the stale old value instead of the updated count.",
        hint: "Update `count += 1;` first, then call `emit CountChanged(count, msg.sender);`.",
      },
      {
        title: "Underflow Guard with Custom Errors",
        concept:
          "Solidity `0.8+` automatically panics on `0 - 1`, but throwing a named **Custom Error** (`revert Underflow();`) tells callers *why* it failed using a tiny 4-byte selector instead of a generic panic code.",
        instruction:
          "In `decrement()`, check `if (count == 0) revert Underflow();`, subtract `1`, and emit `CountChanged(count, msg.sender)`.",
        codeExample: `if (count == 0) revert Underflow();
count -= 1;
emit CountChanged(count, msg.sender);`,
        commonMistake:
          "Using `require(count > 0, \"Underflow\")` instead of `revert Underflow()`—the automated EVM grader specifically checks for the custom error `Underflow()`.",
        hint: "Use `if (count == 0) revert Underflow();` before `count -= 1;`.",
      },
      {
        title: "Parameterized Updates (add)",
        concept:
          "`external` functions accept typed ABI arguments (`uint256 value`) and automatically revert if `count + value` overflows `uint256.max`.",
        instruction:
          "In `add(uint256 value)`, add `value` to `count` and emit `CountChanged(count, msg.sender)`.",
        codeExample: `count += value;
emit CountChanged(count, msg.sender);`,
        commonMistake:
          "Returning early or forgetting `emit CountChanged(...)` leaves indexers out of sync.",
        hint: "Write `count += value;` and `emit CountChanged(count, msg.sender);`.",
      },
    ],
    starterFiles: {
      "Counter.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Counter {
    uint256 public count;
    address public immutable owner;

    error Underflow();
    event CountChanged(uint256 indexed newCount, address indexed actor);

    constructor(uint256 initialCount) {
        owner = msg.sender;
        // TODO: initialize count to initialCount
    }

    function increment() external {
        // TODO: increment count by 1 and emit CountChanged
    }

    function decrement() external {
        // TODO: revert Underflow() if count == 0, else decrement by 1 and emit CountChanged
    }

    function add(uint256 value) external {
        // TODO: add value to count and emit CountChanged
    }
}
`,
    },
    solutionFiles: {
      "Counter.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Counter {
    uint256 public count;
    address public immutable owner;

    error Underflow();
    event CountChanged(uint256 indexed newCount, address indexed actor);

    constructor(uint256 initialCount) {
        owner = msg.sender;
        count = initialCount;
    }

    function increment() external {
        count += 1;
        emit CountChanged(count, msg.sender);
    }

    function decrement() external {
        if (count == 0) revert Underflow();
        count -= 1;
        emit CountChanged(count, msg.sender);
    }

    function add(uint256 value) external {
        count += value;
        emit CountChanged(count, msg.sender);
    }
}
`,
    },
  },
  {
    id: "ether-vault",
    number: 2,
    title: "EtherVault (Payable + CEI)",
    difficulty: "Beginner",
    contractName: "EtherVault",
    activeFile: "EtherVault.sol",
    summary:
      "Handle native ETH deposits via receive(), enforce owner access control, and prevent reentrancy with Checks-Effects-Interactions.",
    xpReward: 250,
    steps: [
      {
        title: "Payable Deposits & Pause Checks",
        concept:
          "Marking a function `payable` allows callers to attach native ETH (`msg.value` in Wei). Checking preconditions (`paused`, `msg.value == 0`) first avoids wasting storage writes on invalid calls.",
        instruction:
          "In `deposit()`, revert `ContractPaused()` if `paused` is true, revert `ZeroAmount()` if `msg.value == 0`, add `msg.value` to `balances[msg.sender]`, and emit `Deposited(msg.sender, msg.value)`.",
        codeExample: `if (paused) revert ContractPaused();
if (msg.value == 0) revert ZeroAmount();
balances[msg.sender] += msg.value;
emit Deposited(msg.sender, msg.value);`,
        commonMistake:
          "Marking `deposit()` `external` instead of `public`: `receive()` calls `deposit()` internally, which requires `public` visibility.",
        hint: "Check `paused` and `msg.value == 0` first, then credit `balances[msg.sender]`.",
      },
      {
        title: "Plain ETH Transfers via `receive()`",
        concept:
          "`receive() external payable` executes whenever someone sends raw ETH with empty calldata (like a regular MetaMask transfer to the contract address).",
        instruction:
          "Verify `receive()` forwards directly to `deposit()` so raw ETH deposits credit `balances[msg.sender]` identically.",
        codeExample: `receive() external payable {
    deposit();
}`,
        commonMistake:
          "Using `tx.origin` inside `deposit()`—here `receive()` calls `deposit()` internally (`JUMP`), so `msg.sender` stays the original caller!",
        hint: "`receive()` is already wired in the starter; completing `deposit()` makes raw ETH transfers work.",
      },
      {
        title: "CEI-Safe Withdrawals",
        concept:
          "In **Checks-Effects-Interactions (CEI)**, you MUST subtract `balances[msg.sender]` **before** calling `msg.sender.call{value: amount}(\"\")`. Otherwise a malicious contract's `receive()` could re-enter `withdraw()` while its balance is still un-deducted.",
        instruction:
          "In `withdraw(uint256 amount)`, check `bal < amount` → revert `InsufficientBalance()`, subtract `amount` from `balances[msg.sender]`, send ETH via `.call{value: amount}(\"\")`, revert `TransferFailed()` if `!ok`, and emit `Withdrawn`.",
        codeExample: `uint256 bal = balances[msg.sender];
if (bal < amount) revert InsufficientBalance();
balances[msg.sender] = bal - amount;
(bool ok, ) = msg.sender.call{value: amount}("");
if (!ok) revert TransferFailed();
emit Withdrawn(msg.sender, amount);`,
        commonMistake:
          "Using `.transfer(amount)` instead of `.call{value: amount}(\"\")`—`.transfer` caps gas at 2,300 and breaks Safe/smart wallets.",
        hint: "Update `balances[msg.sender] = bal - amount;` before the `.call`.",
      },
      {
        title: "Owner-Only Circuit Breaker (`setPaused`)",
        concept:
          "Emergency pause switches let protocol admins halt new deposits if an upstream dependency breaks, while still allowing users to withdraw existing funds.",
        instruction:
          "In `setPaused(bool _paused)`, check `if (msg.sender != owner) revert Unauthorized();` and set `paused = _paused;`.",
        codeExample: `if (msg.sender != owner) revert Unauthorized();
paused = _paused;`,
        commonMistake:
          "Blocking `withdraw()` when `paused == true`: never trap user withdrawals during a pause unless an exploit directly targets withdrawal accounting.",
        hint: "Guard `setPaused` with `if (msg.sender != owner) revert Unauthorized();`.",
      },
    ],
    starterFiles: {
      "EtherVault.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EtherVault {
    address public immutable owner;
    bool public paused;
    mapping(address => uint256) public balances;

    error Unauthorized();
    error ContractPaused();
    error ZeroAmount();
    error InsufficientBalance();
    error TransferFailed();

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        // TODO: revert ContractPaused if paused, ZeroAmount if msg.value == 0,
        // update balances[msg.sender] and emit Deposited
    }

    function withdraw(uint256 amount) external {
        // TODO: check balance, subtract balance BEFORE external .call (CEI), emit Withdrawn
    }

    function setPaused(bool _paused) external {
        // TODO: only owner may toggle paused
    }
}
`,
    },
    solutionFiles: {
      "EtherVault.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EtherVault {
    address public immutable owner;
    bool public paused;
    mapping(address => uint256) public balances;

    error Unauthorized();
    error ContractPaused();
    error ZeroAmount();
    error InsufficientBalance();
    error TransferFailed();

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        if (paused) revert ContractPaused();
        if (msg.value == 0) revert ZeroAmount();
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        uint256 bal = balances[msg.sender];
        if (bal < amount) revert InsufficientBalance();
        balances[msg.sender] = bal - amount;
        (bool ok, ) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit Withdrawn(msg.sender, amount);
    }

    function setPaused(bool _paused) external {
        if (msg.sender != owner) revert Unauthorized();
        paused = _paused;
    }
}
`,
    },
  },
  {
    id: "custom-erc20",
    number: 3,
    title: "Capped ERC-20 Token",
    difficulty: "Intermediate",
    contractName: "CustomERC20",
    activeFile: "CustomERC20.sol",
    summary:
      "Compose battle-tested OpenZeppelin ERC20 and Ownable contracts with a hard MAX_SUPPLY invariant and user burn.",
    xpReward: 250,
    steps: [
      {
        title: "Composing Multiple Inheritance Constructors",
        concept:
          "When inheriting from `ERC20` and `Ownable`, your child `constructor` passes arguments up to both parent constructors (`ERC20(\"ForgeToken\", \"FRG\") Ownable(msg.sender)`).",
        instruction:
          "Inside `constructor(uint256 initialSupply)`, enforce `initialSupply <= MAX_SUPPLY` (reverting `ExceedsMaxSupply()` otherwise) and mint `initialSupply` to `msg.sender`.",
        codeExample: `if (initialSupply > MAX_SUPPLY) revert ExceedsMaxSupply();
_mint(msg.sender, initialSupply);`,
        commonMistake:
          "Forgetting `1 ether = 10^18` wei scaling when deploying: `100_000 ether` represents 100,000 whole 18-decimal tokens.",
        hint: "Call `_mint(msg.sender, initialSupply);` after checking `initialSupply > MAX_SUPPLY`.",
      },
      {
        title: "Supply Cap Invariant in `mint`",
        concept:
          "An **invariant** is a rule that must NEVER break—here `totalSupply() <= MAX_SUPPLY`. Checking `totalSupply() + amount > MAX_SUPPLY` before `_mint` ensures even the owner cannot inflate supply past 1,000,000 tokens.",
        instruction:
          "In `mint(address to, uint256 amount)` (already guarded by `onlyOwner`), revert `ExceedsMaxSupply()` if `totalSupply() + amount > MAX_SUPPLY`, then call `_mint(to, amount)`.",
        codeExample: `if (totalSupply() + amount > MAX_SUPPLY) revert ExceedsMaxSupply();
_mint(to, amount);`,
        commonMistake:
          "Checking `amount > MAX_SUPPLY` instead of `totalSupply() + amount > MAX_SUPPLY`—allowing infinite mints in smaller batches!",
        hint: "Always add existing `totalSupply()` to `amount` when comparing against `MAX_SUPPLY`.",
      },
      {
        title: "Owner Access Control (`onlyOwner`)",
        concept:
          "OpenZeppelin's `Ownable` modifier checks `owner() == _msgSender()` and reverts with `OwnableUnauthorizedAccount(caller)` for anyone else.",
        instruction:
          "Keep `onlyOwner` on `mint` so unauthorized users cannot mint tokens to themselves.",
        codeExample: `function mint(address to, uint256 amount) external onlyOwner { ... }`,
        commonMistake:
          "Forgetting `onlyOwner` turns your token into a free-mint faucet anyone can drain.",
        hint: "`onlyOwner` is already declared on `mint`; verify no other function exposes `_mint` publicly.",
      },
      {
        title: "Self-Service Token Burning",
        concept:
          "OpenZeppelin's internal `_burn(account, amount)` verifies balance, subtracts from `balances[account]`, decreases `totalSupply`, and emits `Transfer(account, address(0), amount)`.",
        instruction:
          "In `burn(uint256 amount)`, call `_burn(msg.sender, amount);` so any holder can burn their own tokens (never another user's!).",
        codeExample: `function burn(uint256 amount) external {
    _burn(msg.sender, amount);
}`,
        commonMistake:
          "Accepting an `address from` parameter without checking allowance would let anyone burn anyone else's tokens! Always pass `msg.sender`.",
        hint: "Call `_burn(msg.sender, amount);` inside `burn`.",
      },
    ],
    starterFiles: {
      "CustomERC20.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract CustomERC20 is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;

    error ExceedsMaxSupply();

    constructor(uint256 initialSupply)
        ERC20("ForgeToken", "FRG")
        Ownable(msg.sender)
    {
        // TODO: check initialSupply <= MAX_SUPPLY and _mint to msg.sender
    }

    function mint(address to, uint256 amount) external onlyOwner {
        // TODO: enforce totalSupply() + amount <= MAX_SUPPLY and _mint
    }

    function burn(uint256 amount) external {
        // TODO: allow caller to burn their own tokens
    }
}
`,
    },
    solutionFiles: {
      "CustomERC20.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract CustomERC20 is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;

    error ExceedsMaxSupply();

    constructor(uint256 initialSupply)
        ERC20("ForgeToken", "FRG")
        Ownable(msg.sender)
    {
        if (initialSupply > MAX_SUPPLY) revert ExceedsMaxSupply();
        _mint(msg.sender, initialSupply);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        if (totalSupply() + amount > MAX_SUPPLY) revert ExceedsMaxSupply();
        _mint(to, amount);
    }

    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
`,
    },
  },
  {
    id: "crowdfund",
    number: 4,
    title: "CrowdFund Escrow (Time-Locks)",
    difficulty: "Intermediate",
    contractName: "CrowdFund",
    activeFile: "CrowdFund.sol",
    summary:
      "Build a state-machine escrow with block.timestamp deadlines, pledges, creator claims, and contributor refunds.",
    xpReward: 250,
    steps: [
      {
        title: "Launching Campaigns with `block.timestamp`",
        concept:
          "`block.timestamp` returns the current block's Unix timestamp in seconds. Storing `endAt = block.timestamp + duration` creates an immutable deadline on-chain.",
        instruction:
          "In `launch(uint256 goal, uint256 duration)`, require `goal > 0 && duration > 0`, assign `id = nextId++`, store the `Campaign` struct in `campaigns[id]`, and emit `Launched(id, msg.sender, goal, endAt)`.",
        codeExample: `require(goal > 0 && duration > 0, "Invalid params");
id = nextId++;
uint256 endAt = block.timestamp + duration;
campaigns[id] = Campaign({
    creator: msg.sender, goal: goal, pledged: 0, endAt: endAt, claimed: false
});
emit Launched(id, msg.sender, goal, endAt);`,
        commonMistake:
          "Using `++nextId` instead of `nextId++`: post-increment starts IDs cleanly at `0` so the first campaign is `campaigns[0]`.",
        hint: "Use `id = nextId++;` and compute `endAt = block.timestamp + duration`.",
      },
      {
        title: "Recording Backer Pledges (`storage` Pointer)",
        concept:
          "Remember Module 2: loading `Campaign storage c = campaigns[id];` lets us mutate `c.pledged` directly on-chain. We also track `pledgedAmount[id][msg.sender]` individually in case a refund is needed later.",
        instruction:
          "In `pledge(uint256 id)`, check campaign exists (`c.creator != address(0)`), deadline hasn't passed (`block.timestamp <= c.endAt`), and `msg.value > 0`. Increment `c.pledged` and `pledgedAmount[id][msg.sender]`, then emit `Pledged`.",
        codeExample: `Campaign storage c = campaigns[id];
require(c.creator != address(0), "Not found");
require(block.timestamp <= c.endAt, "Ended");
require(msg.value > 0, "Zero pledge");
c.pledged += msg.value;
pledgedAmount[id][msg.sender] += msg.value;
emit Pledged(id, msg.sender, msg.value);`,
        commonMistake:
          "Using `Campaign memory c` instead of `Campaign storage c`—`c.pledged` wouldn't persist!",
        hint: "Check `block.timestamp <= c.endAt` and update both `c.pledged` and `pledgedAmount[id][msg.sender]`.",
      },
      {
        title: "Creator Claim When Goal Is Met",
        concept:
          "Because multiple independent campaigns share one `CrowdFund` contract's ETH balance, `claim(id)` must ONLY transfer `c.pledged` (never `address(this).balance`!) and set `c.claimed = true` before transferring.",
        instruction:
          "In `claim(uint256 id)`, verify `msg.sender == c.creator`, `block.timestamp > c.endAt`, `c.pledged >= c.goal`, and `!c.claimed`. Set `c.claimed = true`, send `c.pledged` ETH to `c.creator`, and emit `Claimed`.",
        codeExample: `c.claimed = true;
(bool ok, ) = c.creator.call{value: c.pledged}("");
require(ok, "Transfer failed");
emit Claimed(id, c.pledged);`,
        commonMistake:
          "Sending `address(this).balance` instead of `c.pledged` would steal ETH pledged to *other* active campaigns!",
        hint: "Always mark `c.claimed = true` before `.call{value: c.pledged}(\"\")`.",
      },
      {
        title: "Backer Refunds When Goal Fails",
        concept:
          "If the deadline passes and `c.pledged < c.goal`, backers pull their own refunds individually (**Pull-over-Push pattern**) so one reverting recipient never blocks anyone else.",
        instruction:
          "In `refund(uint256 id)`, require `block.timestamp > c.endAt`, `c.pledged < c.goal`, and `bal > 0`. Reset `pledgedAmount[id][msg.sender] = 0` BEFORE sending `bal` ETH, and emit `Refunded`.",
        codeExample: `pledgedAmount[id][msg.sender] = 0;
(bool ok, ) = msg.sender.call{value: bal}("");
require(ok, "Refund failed");
emit Refunded(id, msg.sender, bal);`,
        commonMistake:
          "Forgetting to zero `pledgedAmount[id][msg.sender] = 0` allows a backer to drain other campaigns via repeated `refund()` calls!",
        hint: "Zero `pledgedAmount[id][msg.sender]` before sending `bal`.",
      },
    ],
    starterFiles: {
      "CrowdFund.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CrowdFund {
    struct Campaign {
        address creator;
        uint256 goal;
        uint256 pledged;
        uint256 endAt;
        bool claimed;
    }

    uint256 public nextId;
    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => mapping(address => uint256)) public pledgedAmount;

    event Launched(uint256 indexed id, address indexed creator, uint256 goal, uint256 endAt);
    event Pledged(uint256 indexed id, address indexed backer, uint256 amount);
    event Claimed(uint256 indexed id, uint256 amount);
    event Refunded(uint256 indexed id, address indexed backer, uint256 amount);

    function launch(uint256 goal, uint256 duration) external returns (uint256 id) {
        // TODO: validate goal > 0 and duration > 0, store Campaign, emit Launched
    }

    function pledge(uint256 id) external payable {
        // TODO: require block.timestamp <= endAt and msg.value > 0, record pledge
    }

    function claim(uint256 id) external {
        // TODO: only creator, after endAt, pledged >= goal, not claimed; CEI transfer
    }

    function refund(uint256 id) external {
        // TODO: after endAt, pledged < goal, caller has pledgedAmount > 0; CEI refund
    }
}
`,
    },
    solutionFiles: {
      "CrowdFund.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CrowdFund {
    struct Campaign {
        address creator;
        uint256 goal;
        uint256 pledged;
        uint256 endAt;
        bool claimed;
    }

    uint256 public nextId;
    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => mapping(address => uint256)) public pledgedAmount;

    event Launched(uint256 indexed id, address indexed creator, uint256 goal, uint256 endAt);
    event Pledged(uint256 indexed id, address indexed backer, uint256 amount);
    event Claimed(uint256 indexed id, uint256 amount);
    event Refunded(uint256 indexed id, address indexed backer, uint256 amount);

    function launch(uint256 goal, uint256 duration) external returns (uint256 id) {
        require(goal > 0 && duration > 0, "Invalid params");
        id = nextId++;
        uint256 endAt = block.timestamp + duration;
        campaigns[id] = Campaign({
            creator: msg.sender,
            goal: goal,
            pledged: 0,
            endAt: endAt,
            claimed: false
        });
        emit Launched(id, msg.sender, goal, endAt);
    }

    function pledge(uint256 id) external payable {
        Campaign storage c = campaigns[id];
        require(c.creator != address(0), "Not found");
        require(block.timestamp <= c.endAt, "Ended");
        require(msg.value > 0, "Zero pledge");
        c.pledged += msg.value;
        pledgedAmount[id][msg.sender] += msg.value;
        emit Pledged(id, msg.sender, msg.value);
    }

    function claim(uint256 id) external {
        Campaign storage c = campaigns[id];
        require(msg.sender == c.creator, "Not creator");
        require(block.timestamp > c.endAt, "Not ended");
        require(c.pledged >= c.goal, "Goal not met");
        require(!c.claimed, "Already claimed");

        c.claimed = true;
        (bool ok, ) = c.creator.call{value: c.pledged}("");
        require(ok, "Transfer failed");
        emit Claimed(id, c.pledged);
    }

    function refund(uint256 id) external {
        Campaign storage c = campaigns[id];
        require(block.timestamp > c.endAt, "Not ended");
        require(c.pledged < c.goal, "Goal was met");
        uint256 bal = pledgedAmount[id][msg.sender];
        require(bal > 0, "Nothing to refund");

        pledgedAmount[id][msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: bal}("");
        require(ok, "Refund failed");
        emit Refunded(id, msg.sender, bal);
    }
}
`,
    },
  },
  {
    id: "multisig-wallet",
    number: 5,
    title: "MultiSig Governance Wallet",
    difficulty: "Advanced",
    contractName: "MultiSigWallet",
    activeFile: "MultiSigWallet.sol",
    summary:
      "Implement M-of-N owner consensus, confirmation tracking, revocations, and arbitrary low-level call execution.",
    xpReward: 250,
    steps: [
      {
        title: "Submitting Proposals",
        concept:
          "A Multisig acts as a shared treasury controlled by `N` owners where any action requires `M` (`required`) approvals. `submitTransaction` queues an arbitrary `(to, value, data)` call so it can even upgrade contracts or transfer ERC-20s—not just send ETH.",
        instruction:
          "In `submitTransaction`, assign `txIndex = transactions.length`, push a new `Transaction` (`executed: false`, `numConfirmations: 0`), and emit `SubmitTransaction`.",
        codeExample: `txIndex = transactions.length;
transactions.push(Transaction({
    to: _to, value: _value, data: _data, executed: false, numConfirmations: 0
}));
emit SubmitTransaction(msg.sender, txIndex, _to, _value);`,
        commonMistake:
          "Auto-confirming inside `submitTransaction` when the tests expect explicit `confirmTransaction` calls—keep `numConfirmations: 0` on submit.",
        hint: "Push the `Transaction` struct and emit `SubmitTransaction(msg.sender, txIndex, _to, _value)`.",
      },
      {
        title: "Confirming Proposals Without Double-Voting",
        concept:
          "Each owner can confirm a pending proposal **at most once**. Storing `isConfirmed[_txIndex][msg.sender]` prevents one owner from confirming twice to fake `M` approvals.",
        instruction:
          "In `confirmTransaction`, validate `_txIndex < transactions.length`, `!transaction.executed`, and `!isConfirmed[_txIndex][msg.sender]`. Set `isConfirmed` true, increment `numConfirmations`, and emit `ConfirmTransaction`.",
        codeExample: `require(_txIndex < transactions.length, "Tx does not exist");
Transaction storage transaction = transactions[_txIndex];
require(!transaction.executed, "Already executed");
require(!isConfirmed[_txIndex][msg.sender], "Already confirmed");
isConfirmed[_txIndex][msg.sender] = true;
transaction.numConfirmations += 1;
emit ConfirmTransaction(msg.sender, _txIndex);`,
        commonMistake:
          "Forgetting `!isConfirmed[_txIndex][msg.sender]` would let a single compromised owner confirm `M` times and drain the treasury alone!",
        hint: "Use `Transaction storage transaction = transactions[_txIndex];` and check `isConfirmed`.",
      },
      {
        title: "Revoking Prior Approvals",
        concept:
          "If circumstances change before execution, an owner who already confirmed should be able to withdraw their vote.",
        instruction:
          "In `revokeConfirmation`, verify the tx exists, is not executed, and `isConfirmed[_txIndex][msg.sender]` is true. Reset `isConfirmed` to false, decrement `numConfirmations`, and emit `RevokeConfirmation`.",
        codeExample: `require(isConfirmed[_txIndex][msg.sender], "Not confirmed");
isConfirmed[_txIndex][msg.sender] = false;
transaction.numConfirmations -= 1;
emit RevokeConfirmation(msg.sender, _txIndex);`,
        commonMistake:
          "Allowing revocation *after* `transaction.executed == true`—always check `!transaction.executed`.",
        hint: "Mirror `confirmTransaction` in reverse while checking `isConfirmed` is true.",
      },
      {
        title: "Consensus Execution via Low-Level `call`",
        concept:
          "Once `numConfirmations >= required`, any owner can execute the transaction. Marking `transaction.executed = true` BEFORE `.call{value: ...}(data)` stops reentrancy.",
        instruction:
          "In `executeTransaction`, verify existence, `!executed`, and `numConfirmations >= required`. Set `transaction.executed = true`, execute `transaction.to.call{value: transaction.value}(transaction.data)`, require `ok`, and emit `ExecuteTransaction`.",
        codeExample: `require(transaction.numConfirmations >= required, "Not enough confirmations");
transaction.executed = true;
(bool ok, ) = transaction.to.call{value: transaction.value}(transaction.data);
require(ok, "Execution failed");
emit ExecuteTransaction(msg.sender, _txIndex);`,
        commonMistake:
          "Setting `executed = true` AFTER `.call` lets a malicious target contract re-enter `executeTransaction` repeatedly.",
        hint: "Set `transaction.executed = true;` first, then invoke `transaction.to.call{value: ...}`.",
      },
    ],
    starterFiles: {
      "MultiSigWallet.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MultiSigWallet {
    struct Transaction {
        address to;
        uint256 value;
        bytes data;
        bool executed;
        uint256 numConfirmations;
    }

    address[] public owners;
    mapping(address => bool) public isOwner;
    uint256 public required;
    Transaction[] public transactions;
    mapping(uint256 => mapping(address => bool)) public isConfirmed;

    event Deposit(address indexed sender, uint256 amount);
    event SubmitTransaction(address indexed owner, uint256 indexed txIndex, address indexed to, uint256 value);
    event ConfirmTransaction(address indexed owner, uint256 indexed txIndex);
    event RevokeConfirmation(address indexed owner, uint256 indexed txIndex);
    event ExecuteTransaction(address indexed owner, uint256 indexed txIndex);

    modifier onlyOwner() {
        require(isOwner[msg.sender], "Not owner");
        _;
    }

    constructor(address[] memory _owners, uint256 _required) {
        require(_owners.length > 0, "Owners required");
        require(_required > 0 && _required <= _owners.length, "Invalid threshold");
        for (uint256 i = 0; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0) && !isOwner[owner], "Invalid owner");
            isOwner[owner] = true;
            owners.push(owner);
        }
        required = _required;
    }

    receive() external payable {
        emit Deposit(msg.sender, msg.value);
    }

    function submitTransaction(address _to, uint256 _value, bytes calldata _data) external onlyOwner returns (uint256 txIndex) {
        // TODO: push Transaction to transactions array and emit SubmitTransaction
    }

    function confirmTransaction(uint256 _txIndex) external onlyOwner {
        // TODO: verify exists, not executed, not already confirmed by msg.sender; increment numConfirmations
    }

    function revokeConfirmation(uint256 _txIndex) external onlyOwner {
        // TODO: verify exists, not executed, confirmed by msg.sender; decrement numConfirmations
    }

    function executeTransaction(uint256 _txIndex) external onlyOwner {
        // TODO: verify numConfirmations >= required, mark executed = true BEFORE low-level call
    }
}
`,
    },
    solutionFiles: {
      "MultiSigWallet.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MultiSigWallet {
    struct Transaction {
        address to;
        uint256 value;
        bytes data;
        bool executed;
        uint256 numConfirmations;
    }

    address[] public owners;
    mapping(address => bool) public isOwner;
    uint256 public required;
    Transaction[] public transactions;
    mapping(uint256 => mapping(address => bool)) public isConfirmed;

    event Deposit(address indexed sender, uint256 amount);
    event SubmitTransaction(address indexed owner, uint256 indexed txIndex, address indexed to, uint256 value);
    event ConfirmTransaction(address indexed owner, uint256 indexed txIndex);
    event RevokeConfirmation(address indexed owner, uint256 indexed txIndex);
    event ExecuteTransaction(address indexed owner, uint256 indexed txIndex);

    modifier onlyOwner() {
        require(isOwner[msg.sender], "Not owner");
        _;
    }

    constructor(address[] memory _owners, uint256 _required) {
        require(_owners.length > 0, "Owners required");
        require(_required > 0 && _required <= _owners.length, "Invalid threshold");
        for (uint256 i = 0; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0) && !isOwner[owner], "Invalid owner");
            isOwner[owner] = true;
            owners.push(owner);
        }
        required = _required;
    }

    receive() external payable {
        emit Deposit(msg.sender, msg.value);
    }

    function submitTransaction(address _to, uint256 _value, bytes calldata _data) external onlyOwner returns (uint256 txIndex) {
        txIndex = transactions.length;
        transactions.push(Transaction({
            to: _to,
            value: _value,
            data: _data,
            executed: false,
            numConfirmations: 0
        }));
        emit SubmitTransaction(msg.sender, txIndex, _to, _value);
    }

    function confirmTransaction(uint256 _txIndex) external onlyOwner {
        require(_txIndex < transactions.length, "Tx does not exist");
        Transaction storage transaction = transactions[_txIndex];
        require(!transaction.executed, "Already executed");
        require(!isConfirmed[_txIndex][msg.sender], "Already confirmed");

        isConfirmed[_txIndex][msg.sender] = true;
        transaction.numConfirmations += 1;
        emit ConfirmTransaction(msg.sender, _txIndex);
    }

    function revokeConfirmation(uint256 _txIndex) external onlyOwner {
        require(_txIndex < transactions.length, "Tx does not exist");
        Transaction storage transaction = transactions[_txIndex];
        require(!transaction.executed, "Already executed");
        require(isConfirmed[_txIndex][msg.sender], "Not confirmed");

        isConfirmed[_txIndex][msg.sender] = false;
        transaction.numConfirmations -= 1;
        emit RevokeConfirmation(msg.sender, _txIndex);
    }

    function executeTransaction(uint256 _txIndex) external onlyOwner {
        require(_txIndex < transactions.length, "Tx does not exist");
        Transaction storage transaction = transactions[_txIndex];
        require(!transaction.executed, "Already executed");
        require(transaction.numConfirmations >= required, "Not enough confirmations");

        transaction.executed = true;
        (bool ok, ) = transaction.to.call{value: transaction.value}(transaction.data);
        require(ok, "Execution failed");
        emit ExecuteTransaction(msg.sender, _txIndex);
    }
}
`,
    },
  },
  {
    id: "mini-amm",
    number: 6,
    title: "MiniAMM Constant-Product DEX",
    difficulty: "Advanced",
    contractName: "MiniAMM",
    activeFile: "MiniAMM.sol",
    summary:
      "Build a dual-token AMM pool implementing x*y=k swaps, 0.3% LP fees, slippage guards, and LP share mint/burn.",
    xpReward: 250,
    steps: [
      {
        title: "Seeding Liquidity (`addLiquidity`)",
        concept:
          "Unlike order-book exchanges, an AMM holds reserves `(reserve0, reserve1)` supplied by Liquidity Providers (LPs). On the very first deposit (`totalShares == 0`), LP shares equal the geometric mean `Math.sqrt(amount0 * amount1)`; subsequent LPs mint `min(amount0 * totalShares / reserve0, amount1 * totalShares / reserve1)`.",
        instruction:
          "Pull `amount0` and `amount1` via `transferFrom`, compute `mintedShares`, revert `InsufficientLiquidity()` if 0, update `shares`, `totalShares`, `reserve0`, `reserve1`, and emit `LiquidityAdded`.",
        codeExample: `if (totalShares == 0) {
    mintedShares = Math.sqrt(amount0 * amount1);
} else {
    mintedShares = Math.min((amount0 * totalShares) / reserve0, (amount1 * totalShares) / reserve1);
}`,
        commonMistake:
          "Using `Math.max` instead of `Math.min` on subsequent deposits would let an imbalanced LP steal existing pool value!",
        hint: "Pull both tokens first via `transferFrom`, then compute `mintedShares` using `Math.sqrt` or `Math.min`.",
      },
      {
        title: "Pro-Rata Withdrawal (`removeLiquidity`)",
        concept:
          "Burning `shareAmount` out of `totalShares` entitles the LP to that exact fraction of *both* current reserves—including any swap fees accumulated while they were in the pool!",
        instruction:
          "In `removeLiquidity`, check `shareAmount > 0 && shares[msg.sender] >= shareAmount`, compute `amount0 = (shareAmount * reserve0) / totalShares` and `amount1` identically, burn shares, subtract reserves, transfer tokens out, and emit `LiquidityRemoved`.",
        codeExample: `amount0 = (shareAmount * reserve0) / totalShares;
amount1 = (shareAmount * reserve1) / totalShares;
shares[msg.sender] -= shareAmount;
totalShares -= shareAmount;`,
        commonMistake:
          "Updating `totalShares` *before* computing `amount0` / `amount1` causes division by the reduced denominator (or zero!).",
        hint: "Compute `amount0` and `amount1` using `totalShares` *before* subtracting `shareAmount`.",
      },
      {
        title: "Constant-Product Swap Math with 0.3% Fee",
        concept:
          "To keep `(reserveIn + amountInAfterFee) * (reserveOut - amountOut) >= reserveIn * reserveOut`, the output amount with a 0.3% LP fee (`997 / 1000`) is `amountOut = (resOut * amountIn * 997) / (resIn * 1000 + amountIn * 997)`. Because the 0.3% fee stays in `reserveIn`, `k = reserve0 * reserve1` strictly **grows** on every swap!",
        instruction:
          "In `swap`, validate `tokenIn`, identify `(inTok, outTok, resIn, resOut)`, pull `amountIn`, compute `amountInWithFee = amountIn * 997` and `amountOut`.",
        codeExample: `uint256 amountInWithFee = amountIn * 997;
amountOut = (resOut * amountInWithFee) / (resIn * 1000 + amountInWithFee);`,
        commonMistake:
          "Dividing by `1000` before multiplying (`(amountIn / 1000) * 997`) truncates small amounts to zero! Always multiply before dividing in Solidity.",
        hint: "Keep full precision by multiplying `amountIn * 997` before dividing by `(resIn * 1000 + amountInWithFee)`.",
      },
      {
        title: "Slippage Guard (`minAmountOut`) & Reserve Sync",
        concept:
          "Between signing a swap and block inclusion, another trader or MEV bot can move the pool price. Checking `if (amountOut < minAmountOut) revert SlippageExceeded();` guarantees the user never gets sandwich-attacked below their minimum output.",
        instruction:
          "Revert `SlippageExceeded()` if `amountOut < minAmountOut`, update `reserve0` and `reserve1`, transfer `amountOut` of `outTok` to `msg.sender`, and emit `Swapped`.",
        codeExample: `if (amountOut < minAmountOut) revert SlippageExceeded();
// update reserve0 / reserve1, then:
require(outTok.transfer(msg.sender, amountOut), "Out transfer failed");
emit Swapped(msg.sender, tokenIn, amountIn, amountOut);`,
        commonMistake:
          "Updating `reserve0` and `reserve1` with `amountInWithFee` instead of full `amountIn`—the LP fee stays inside the pool's real balance!",
        hint: "Add full `amountIn` to `resIn` and subtract `amountOut` from `resOut`.",
      },
    ],
    starterFiles: {
      "MockToken.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockToken is ERC20 {
    constructor(string memory name_, string memory symbol_) ERC20(name_, symbol_) {
        _mint(msg.sender, 1_000_000 ether);
    }
}
`,
      "MiniAMM.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

contract MiniAMM {
    IERC20 public immutable token0;
    IERC20 public immutable token1;

    uint256 public reserve0;
    uint256 public reserve1;
    uint256 public totalShares;
    mapping(address => uint256) public shares;

    error InvalidToken();
    error SlippageExceeded();
    error InsufficientLiquidity();

    event LiquidityAdded(address indexed provider, uint256 amount0, uint256 amount1, uint256 sharesMinted);
    event LiquidityRemoved(address indexed provider, uint256 amount0, uint256 amount1, uint256 sharesBurned);
    event Swapped(address indexed trader, address indexed tokenIn, uint256 amountIn, uint256 amountOut);

    constructor(address _token0, address _token1) {
        token0 = IERC20(_token0);
        token1 = IERC20(_token1);
    }

    function addLiquidity(uint256 amount0, uint256 amount1) external returns (uint256 mintedShares) {
        // TODO: transferFrom token0 & token1, compute mintedShares, update reserves & shares
    }

    function removeLiquidity(uint256 shareAmount) external returns (uint256 amount0, uint256 amount1) {
        // TODO: burn shareAmount, compute pro-rata token0 & token1, update reserves, transfer out
    }

    function swap(address tokenIn, uint256 amountIn, uint256 minAmountOut) external returns (uint256 amountOut) {
        // TODO: validate tokenIn, compute 0.3% fee constant-product output, enforce minAmountOut, update reserves
    }
}
`,
    },
    solutionFiles: {
      "MockToken.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockToken is ERC20 {
    constructor(string memory name_, string memory symbol_) ERC20(name_, symbol_) {
        _mint(msg.sender, 1_000_000 ether);
    }
}
`,
      "MiniAMM.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

contract MiniAMM {
    IERC20 public immutable token0;
    IERC20 public immutable token1;

    uint256 public reserve0;
    uint256 public reserve1;
    uint256 public totalShares;
    mapping(address => uint256) public shares;

    error InvalidToken();
    error SlippageExceeded();
    error InsufficientLiquidity();

    event LiquidityAdded(address indexed provider, uint256 amount0, uint256 amount1, uint256 sharesMinted);
    event LiquidityRemoved(address indexed provider, uint256 amount0, uint256 amount1, uint256 sharesBurned);
    event Swapped(address indexed trader, address indexed tokenIn, uint256 amountIn, uint256 amountOut);

    constructor(address _token0, address _token1) {
        token0 = IERC20(_token0);
        token1 = IERC20(_token1);
    }

    function addLiquidity(uint256 amount0, uint256 amount1) external returns (uint256 mintedShares) {
        require(amount0 > 0 && amount1 > 0, "Zero amounts");
        require(token0.transferFrom(msg.sender, address(this), amount0), "T0 transfer failed");
        require(token1.transferFrom(msg.sender, address(this), amount1), "T1 transfer failed");

        if (totalShares == 0) {
            mintedShares = Math.sqrt(amount0 * amount1);
        } else {
            uint256 s0 = (amount0 * totalShares) / reserve0;
            uint256 s1 = (amount1 * totalShares) / reserve1;
            mintedShares = Math.min(s0, s1);
        }
        if (mintedShares == 0) revert InsufficientLiquidity();

        shares[msg.sender] += mintedShares;
        totalShares += mintedShares;
        reserve0 += amount0;
        reserve1 += amount1;

        emit LiquidityAdded(msg.sender, amount0, amount1, mintedShares);
    }

    function removeLiquidity(uint256 shareAmount) external returns (uint256 amount0, uint256 amount1) {
        require(shareAmount > 0 && shares[msg.sender] >= shareAmount, "Invalid shares");
        amount0 = (shareAmount * reserve0) / totalShares;
        amount1 = (shareAmount * reserve1) / totalShares;
        if (amount0 == 0 || amount1 == 0) revert InsufficientLiquidity();

        shares[msg.sender] -= shareAmount;
        totalShares -= shareAmount;
        reserve0 -= amount0;
        reserve1 -= amount1;

        require(token0.transfer(msg.sender, amount0), "T0 transfer failed");
        require(token1.transfer(msg.sender, amount1), "T1 transfer failed");
        emit LiquidityRemoved(msg.sender, amount0, amount1, shareAmount);
    }

    function swap(address tokenIn, uint256 amountIn, uint256 minAmountOut) external returns (uint256 amountOut) {
        if (tokenIn != address(token0) && tokenIn != address(token1)) revert InvalidToken();
        require(amountIn > 0, "Zero amountIn");

        bool isToken0 = tokenIn == address(token0);
        (IERC20 inTok, IERC20 outTok, uint256 resIn, uint256 resOut) = isToken0
            ? (token0, token1, reserve0, reserve1)
            : (token1, token0, reserve1, reserve0);

        require(inTok.transferFrom(msg.sender, address(this), amountIn), "In transfer failed");

        uint256 amountInWithFee = amountIn * 997;
        amountOut = (resOut * amountInWithFee) / (resIn * 1000 + amountInWithFee);
        if (amountOut < minAmountOut) revert SlippageExceeded();

        if (isToken0) {
            reserve0 = resIn + amountIn;
            reserve1 = resOut - amountOut;
        } else {
            reserve1 = resIn + amountIn;
            reserve0 = resOut - amountOut;
        }

        require(outTok.transfer(msg.sender, amountOut), "Out transfer failed");
        emit Swapped(msg.sender, tokenIn, amountIn, amountOut);
    }
}
`,
    },
  },
];
