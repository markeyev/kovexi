export interface SandboxTemplate {
  id: string;
  name: string;
  description: string;
  activeFile: string;
  files: Record<string, string>;
}

export const SANDBOX_TEMPLATES: SandboxTemplate[] = [
  {
    id: "hello-counter",
    name: "Counter + Events & Custom Errors",
    description: "Minimal contract demonstrating state, events, and gas-efficient custom errors.",
    activeFile: "Counter.sol",
    files: {
      "Counter.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Counter {
    uint256 public count;
    address public immutable owner;

    error Underflow();
    event CountUpdated(uint256 indexed newCount, address indexed actor);

    constructor(uint256 initialCount) {
        owner = msg.sender;
        count = initialCount;
    }

    function increment() external {
        count += 1;
        emit CountUpdated(count, msg.sender);
    }

    function decrement() external {
        if (count == 0) revert Underflow();
        count -= 1;
        emit CountUpdated(count, msg.sender);
    }

    function add(uint256 value) external {
        count += value;
        emit CountUpdated(count, msg.sender);
    }
}
`,
    },
  },
  {
    id: "ether-vault",
    name: "Payable EtherVault (CEI)",
    description: "Deposit via receive() and withdraw safely using Checks-Effects-Interactions.",
    activeFile: "EtherVault.sol",
    files: {
      "EtherVault.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EtherVault {
    mapping(address => uint256) public balances;

    error InsufficientBalance(uint256 available, uint256 requested);
    error EthTransferFailed();

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        uint256 bal = balances[msg.sender];
        if (bal < amount) revert InsufficientBalance(bal, amount);

        // Effects before Interactions (CEI)
        balances[msg.sender] = bal - amount;

        (bool ok, ) = msg.sender.call{value: amount}("");
        if (!ok) revert EthTransferFailed();

        emit Withdrawn(msg.sender, amount);
    }
}
`,
    },
  },
  {
    id: "oz-erc20",
    name: "OpenZeppelin ERC-20 + Ownable",
    description: "Uses pre-bundled @openzeppelin/contracts imports.",
    activeFile: "ForgeToken.sol",
    files: {
      "ForgeToken.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract ForgeToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;

    error ExceedsMaxSupply(uint256 requested, uint256 remaining);

    constructor() ERC20("ForgeToken", "FORGE") Ownable(msg.sender) {
        _mint(msg.sender, 100_000 ether);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        uint256 remaining = MAX_SUPPLY - totalSupply();
        if (amount > remaining) revert ExceedsMaxSupply(amount, remaining);
        _mint(to, amount);
    }

    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
`,
    },
  },
];
