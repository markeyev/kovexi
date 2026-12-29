import JSZip from "jszip";

export async function exportFoundryZip(
  files: Record<string, string>,
  contractName = "MyContract"
): Promise<Blob> {
  const zip = new JSZip();

  zip.file(
    "foundry.toml",
    `[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc = "0.8.28"
evm_version = "cancun"
optimizer = true
optimizer_runs = 200
`
  );

  zip.file(
    ".env.example",
    `# Never commit .env to Git! Prefer \`cast wallet import\` for production.
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
ETHERSCAN_API_KEY=YOUR_ETHERSCAN_KEY
`
  );

  const primaryFile = Object.keys(files)[0] ?? `${contractName}.sol`;
  for (const [name, content] of Object.entries(files)) {
    zip.file(`src/${name}`, content);
  }

  zip.file(
    "script/Deploy.s.sol",
    `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {${contractName}} from "../src/${primaryFile}";

contract DeployScript is Script {
    function run() external {
        vm.startBroadcast();
        // Add constructor arguments below if your contract requires them:
        // ${contractName} deployed = new ${contractName}(...);
        // console2.log("Deployed at:", address(deployed));
        vm.stopBroadcast();
    }
}
`
  );

  zip.file(
    "README_DEPLOY.md",
    `# Foundry Export — ${contractName}

## 1. Install Foundry & OpenZeppelin
\`\`\`bash
forge install OpenZeppelin/openzeppelin-contracts foundry-rs/forge-std --no-commit
\`\`\`

## 2. Import Encrypted Deployer Keystore (Recommended)
\`\`\`bash
cast wallet import deployer --interactive
\`\`\`

## 3. Dry-Run Simulation Against Sepolia
\`\`\`bash
forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC_URL --account deployer
\`\`\`

## 4. Broadcast & Verify on Etherscan
\`\`\`bash
forge script script/Deploy.s.sol \\
  --rpc-url $SEPOLIA_RPC_URL \\
  --account deployer \\
  --broadcast \\
  --verify \\
  --etherscan-api-key $ETHERSCAN_API_KEY
\`\`\`
`
  );

  return zip.generateAsync({ type: "blob" });
}
