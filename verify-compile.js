// Compiles every .sol file under contracts/ using the solc npm package
// directly, bypassing Hardhat's compiler-binary downloader (useful in
// sandboxes that can't reach binaries.soliditylang.org). On a normal
// internet connection, just use `npx hardhat compile` instead — this
// script exists purely as a fallback.
const fs = require("fs");
const path = require("path");
const solc = require("solc");

const contractsDir = path.join(__dirname, "contracts");

function findSolFiles(dir, base = dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(findSolFiles(full, base));
    } else if (entry.name.endsWith(".sol")) {
      results.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return results;
}

const solFiles = findSolFiles(contractsDir);
const sources = {};
for (const relPath of solFiles) {
  sources[relPath] = { content: fs.readFileSync(path.join(contractsDir, relPath), "utf8") };
}

function findImports(importPath) {
  // Relative-to-contracts/ resolution first (handles "./X.sol", "interfaces/Y.sol")
  const directAttempt = path.join(contractsDir, importPath);
  if (fs.existsSync(directAttempt)) {
    return { contents: fs.readFileSync(directAttempt, "utf8") };
  }
  // Fall back to node_modules resolution (handles "@openzeppelin/...")
  try {
    const resolved = require.resolve(importPath, { paths: [__dirname] });
    return { contents: fs.readFileSync(resolved, "utf8") };
  } catch (e) {
    return { error: "File not found: " + importPath };
  }
}

const input = {
  language: "Solidity",
  sources,
  settings: {
    evmVersion: "cancun",
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

let hasError = false;
if (output.errors) {
  for (const err of output.errors) {
    if (err.severity === "error") {
      hasError = true;
      console.log("ERROR:", err.formattedMessage);
    } else {
      console.log("WARNING:", err.formattedMessage);
    }
  }
}
if (hasError) process.exit(1);

console.log("\n COMPILATION SUCCESSFUL\n");

for (const [sourceFile, contracts] of Object.entries(output.contracts)) {
  for (const [contractName, contract] of Object.entries(contracts)) {
    const artifactDir = path.join(__dirname, "artifacts", "contracts", sourceFile);
    fs.mkdirSync(artifactDir, { recursive: true });
    const artifact = {
      _format: "hh-sol-artifact-1",
      contractName,
      sourceName: "contracts/" + sourceFile,
      abi: contract.abi,
      bytecode: "0x" + (contract.evm.bytecode.object || ""),
      deployedBytecode: "0x" + (contract.evm.deployedBytecode.object || ""),
      linkReferences: {},
      deployedLinkReferences: {},
    };
    fs.writeFileSync(path.join(artifactDir, contractName + ".json"), JSON.stringify(artifact, null, 2));
    console.log(`Artifact: ${sourceFile} -> ${contractName} (${contract.abi.length} ABI entries)`);
  }
}

const lendingPoolAbi = output.contracts["LendingPool.sol"]["LendingPool"].abi;
fs.writeFileSync(path.join(__dirname, "frontend", "LendingPool.abi.json"), JSON.stringify(lendingPoolAbi, null, 2));
console.log("\nLendingPool ABI written to frontend/LendingPool.abi.json");
