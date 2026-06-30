// ---------------------------------------------------------------------
// Vault — frontend for the LendingPool contract.
// Plain JS + ethers.js v6 (loaded from CDN in index.html). No build step:
// just open index.html in a browser with MetaMask installed, or serve it
// with any static file server.
// ---------------------------------------------------------------------

// TODO: paste your deployed contract address here after running
// `npx hardhat run scripts/deploy.js --network sepolia`
const CONTRACT_ADDRESS = "0x0000000000000000000000000000000000000000";

const LENDING_POOL_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      }
    ],
    "name": "OwnableInvalidOwner",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "OwnableUnauthorizedAccount",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReentrancyGuardReentrantCall",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Borrowed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "CollateralDeposited",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "CollateralWithdrawn",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "baseRatePerYear",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "slopePerYear",
        "type": "uint256"
      }
    ],
    "name": "InterestRateModelUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "liquidator",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "debtRepaid",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "collateralSeized",
        "type": "uint256"
      }
    ],
    "name": "Liquidated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Repaid",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "reserveFactorBps",
        "type": "uint256"
      }
    ],
    "name": "ReserveFactorUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "ReservesWithdrawn",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "ltvBps",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "liquidationThresholdBps",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "liquidationBonusBps",
        "type": "uint256"
      }
    ],
    "name": "RiskParamsUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "ethIn",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "sharesMinted",
        "type": "uint256"
      }
    ],
    "name": "Supplied",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "ethOut",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "sharesBurned",
        "type": "uint256"
      }
    ],
    "name": "Withdrawn",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "ALLOWED_CHAIN_ID",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "accrueInterest",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "baseRatePerYear",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "borrow",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "borrowIndex",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "borrowSnapshots",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "principal",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "interestIndex",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "collateralBalance",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "currentBorrowRatePerSecond",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "currentBorrowRatePerYear",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "currentDebt",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "currentSupplyRatePerYear",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "depositCollateral",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "exchangeRateStored",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "getAccountData",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "supplyShareBalance",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "supplyEthValue",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "collateral",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "debt",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "maxBorrowable",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "health",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "healthFactor",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "invariantCheck",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "lastAccrualTimestamp",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      }
    ],
    "name": "liquidate",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "liquidationBonusBps",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "liquidationThresholdBps",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "ltvBps",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "renounceOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "repay",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "reserveFactorBps",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_baseRatePerYear",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_slopePerYear",
        "type": "uint256"
      }
    ],
    "name": "setInterestRateModel",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_reserveFactorBps",
        "type": "uint256"
      }
    ],
    "name": "setReserveFactor",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_ltvBps",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_liquidationThresholdBps",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_liquidationBonusBps",
        "type": "uint256"
      }
    ],
    "name": "setRiskParams",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "slopePerYear",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "supply",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "supplyShares",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalBorrows",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalCash",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalCollateral",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalReserves",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalSupplyShares",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "utilizationRate",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "shareAmount",
        "type": "uint256"
      }
    ],
    "name": "withdraw",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "withdrawCollateral",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "to",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "withdrawReserves",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "stateMutability": "payable",
    "type": "receive"
  }
];

let provider, signer, userAddress, pool, poolReadOnly;

const $ = (id) => document.getElementById(id);

function fmt(weiValue, decimals = 4) {
  return Number(ethers.formatEther(weiValue)).toFixed(decimals);
}

function setStatus(message, kind = "", elementId = "txStatus") {
  const el = $(elementId);
  el.textContent = message;
  el.className = "tx-status" + (kind ? " is-" + kind : "");
}

// ---------------------------------------------------------------------
// Wallet connection
// ---------------------------------------------------------------------

async function connectWallet() {
  if (!window.ethereum) {
    setStatus("No wallet found. Install MetaMask to use this app.", "error");
    return;
  }
  try {
    provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    signer = await provider.getSigner();
    userAddress = await signer.getAddress();
    pool = new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, signer);

    const network = await provider.getNetwork();
    $("networkBadge").textContent = "Connected: " + userAddress.slice(0, 6) + "…" + userAddress.slice(-4);
    $("networkBadge").classList.add("badge--connected");
    $("networkNameDisplay").textContent = network.name + " (chainId " + network.chainId + ")";
    $("connectBtn").textContent = "Connected";
    $("connectBtn").disabled = true;

    window.ethereum.on("accountsChanged", () => window.location.reload());
    window.ethereum.on("chainChanged", () => window.location.reload());

    await refreshAll();
    setStatus("Wallet connected.", "success");
  } catch (err) {
    console.error(err);
    setStatus("Connection failed: " + (err.message || err), "error");
  }
}

// ---------------------------------------------------------------------
// Reading pool + account state
// ---------------------------------------------------------------------

async function refreshPoolStats() {
  if (!provider) return;
  const readPool = pool || new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, provider);

  const [totalCash, totalBorrows, borrowApy, supplyApy, utilization, reserves] = await Promise.all([
    readPool.totalCash(),
    readPool.totalBorrows(),
    readPool.currentBorrowRatePerYear(),
    readPool.currentSupplyRatePerYear(),
    readPool.utilizationRate(),
    readPool.totalReserves(),
  ]);

  const totalSupplied = totalCash + totalBorrows;
  $("statTotalSupplied").textContent = fmt(totalSupplied, 4) + " ETH";
  $("statTotalBorrowed").textContent = fmt(totalBorrows, 4) + " ETH";
  $("statUtilization").textContent = (Number(utilization) / 1e16).toFixed(2) + "%";
  $("statSupplyApy").textContent = (Number(supplyApy) / 1e16).toFixed(2) + "%";
  $("statBorrowApy").textContent = (Number(borrowApy) / 1e16).toFixed(2) + "%";
  $("statReserves").textContent = fmt(reserves, 4) + " ETH";
}

async function refreshAccountData() {
  if (!pool || !userAddress) return;
  const data = await pool.getAccountData(userAddress);
  // returns: supplyShareBalance, supplyEthValue, collateral, debt, maxBorrowable, health

  $("posSupplied").textContent = fmt(data.supplyEthValue) + " ETH";
  $("posCollateral").textContent = fmt(data.collateral) + " ETH";
  $("posDebt").textContent = fmt(data.debt) + " ETH";
  $("posMaxBorrow").textContent = fmt(data.maxBorrowable) + " ETH";
  $("supplyBalanceDisplay").textContent = fmt(data.supplyEthValue) + " ETH";

  updateGauge(data.health, data.debt);
}

function updateGauge(healthFactorWei, debtWei) {
  const maxUint = ethers.MaxUint256;
  const noDebt = debtWei === 0n;

  if (noDebt) {
    $("gaugeValue").textContent = "∞";
    $("gaugeNeedle").style.left = "100%";
    $("gaugeHint").textContent = "You have no outstanding debt.";
    return;
  }

  const health = Number(healthFactorWei) / 1e18;
  $("gaugeValue").textContent = health.toFixed(2);

  // map health factor [0, 2.0+] onto the 0-100% track
  const clamped = Math.max(0, Math.min(health, 2));
  const pct = (clamped / 2) * 100;
  $("gaugeNeedle").style.left = pct + "%";

  if (health < 1) {
    $("gaugeHint").textContent = "Below 1.0 — this position can be liquidated right now.";
  } else if (health < 1.15) {
    $("gaugeHint").textContent = "Close to the liquidation threshold. Consider adding collateral or repaying debt.";
  } else {
    $("gaugeHint").textContent = "Healthy position.";
  }
}

async function refreshAll() {
  await Promise.all([refreshPoolStats(), refreshAccountData()]);
}

// ---------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------

function requirePool(elementId = "txStatus") {
  if (!pool) {
    setStatus("Connect your wallet first.", "error", elementId);
    return false;
  }
  return true;
}

async function runTx(promiseFn, pendingMsg, successMsg, elementId = "txStatus") {
  if (!requirePool(elementId)) return;
  try {
    setStatus(pendingMsg, "", elementId);
    const tx = await promiseFn();
    setStatus("Waiting for confirmation… (" + tx.hash.slice(0, 10) + "…)", "", elementId);
    await tx.wait();
    setStatus(successMsg, "success", elementId);
    await refreshAll();
  } catch (err) {
    console.error(err);
    const reason = err.reason || err.shortMessage || err.message || String(err);
    setStatus("Transaction failed: " + reason, "error", elementId);
  }
}

$("supplyBtn").addEventListener("click", () => {
  const amount = $("supplyAmount").value;
  if (!amount || Number(amount) <= 0) return setStatus("Enter an amount to supply.", "error");
  runTx(
    () => pool.supply({ value: ethers.parseEther(amount) }),
    "Supplying ETH…",
    "Supplied " + amount + " ETH."
  );
});

$("withdrawBtn").addEventListener("click", () => {
  const shares = $("withdrawShares").value;
  if (!shares || Number(shares) <= 0) return setStatus("Enter a share amount to withdraw.", "error");
  runTx(
    () => pool.withdraw(ethers.parseEther(shares)),
    "Withdrawing…",
    "Withdrawal complete."
  );
});

$("depositCollateralBtn").addEventListener("click", () => {
  const amount = $("collateralAmount").value;
  if (!amount || Number(amount) <= 0) return setStatus("Enter an amount to deposit.", "error");
  runTx(
    () => pool.depositCollateral({ value: ethers.parseEther(amount) }),
    "Depositing collateral…",
    "Deposited " + amount + " ETH as collateral."
  );
});

$("withdrawCollateralBtn").addEventListener("click", () => {
  const amount = $("withdrawCollateralAmount").value;
  if (!amount || Number(amount) <= 0) return setStatus("Enter an amount to withdraw.", "error");
  runTx(
    () => pool.withdrawCollateral(ethers.parseEther(amount)),
    "Withdrawing collateral…",
    "Collateral withdrawn."
  );
});

$("borrowBtn").addEventListener("click", () => {
  const amount = $("borrowAmount").value;
  if (!amount || Number(amount) <= 0) return setStatus("Enter an amount to borrow.", "error");
  runTx(
    () => pool.borrow(ethers.parseEther(amount)),
    "Borrowing…",
    "Borrowed " + amount + " ETH."
  );
});

$("repayBtn").addEventListener("click", () => {
  const amount = $("repayAmount").value;
  if (!amount || Number(amount) <= 0) return setStatus("Enter an amount to repay.", "error");
  runTx(
    () => pool.repay({ value: ethers.parseEther(amount) }),
    "Repaying…",
    "Repaid " + amount + " ETH."
  );
});

$("checkHealthBtn").addEventListener("click", async () => {
  const addr = $("liquidateAddress").value.trim();
  if (!ethers.isAddress(addr)) return setStatus("Enter a valid address.", "error", "liquidateTxStatus");
  try {
    const readPool = pool || new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, provider);
    const health = await readPool.healthFactor(addr);
    const display = health === ethers.MaxUint256 ? "∞ (no debt)" : (Number(health) / 1e18).toFixed(3);
    $("liquidateHealthDisplay").textContent = display;
  } catch (err) {
    setStatus("Couldn't check health: " + (err.message || err), "error", "liquidateTxStatus");
  }
});

$("liquidateBtn").addEventListener("click", () => {
  const addr = $("liquidateAddress").value.trim();
  const amount = $("liquidateAmount").value;
  if (!ethers.isAddress(addr)) return setStatus("Enter a valid borrower address.", "error", "liquidateTxStatus");
  if (!amount || Number(amount) <= 0) return setStatus("Enter an amount to send.", "error", "liquidateTxStatus");
  runTx(
    () => pool.liquidate(addr, { value: ethers.parseEther(amount) }),
    "Liquidating…",
    "Liquidation complete.",
    "liquidateTxStatus"
  );
});

// ---------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("is-active"));
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
    document.querySelector(`.panel[data-panel="${tab.dataset.tab}"]`).classList.add("is-active");
  });
});

// ---------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// Wallet-connect warning modal
// ---------------------------------------------------------------------

const walletWarningOverlay = $("walletWarningOverlay");
const walletWarningConfirm = $("walletWarningConfirm");
const walletWarningCancel = $("walletWarningCancel");
let walletWarningAcknowledged = false;

function openWalletWarning() {
  walletWarningOverlay.hidden = false;
  walletWarningConfirm.focus();
  document.addEventListener("keydown", onWalletWarningKeydown);
}

function closeWalletWarning() {
  walletWarningOverlay.hidden = true;
  document.removeEventListener("keydown", onWalletWarningKeydown);
  $("connectBtn").focus();
}

function onWalletWarningKeydown(e) {
  if (e.key === "Escape") closeWalletWarning();
}

walletWarningConfirm.addEventListener("click", () => {
  walletWarningAcknowledged = true;
  closeWalletWarning();
  connectWallet();
});

walletWarningCancel.addEventListener("click", closeWalletWarning);

walletWarningOverlay.addEventListener("click", (e) => {
  if (e.target === walletWarningOverlay) closeWalletWarning();
});

$("connectBtn").addEventListener("click", () => {
  if (walletWarningAcknowledged) {
    connectWallet();
  } else {
    openWalletWarning();
  }
});
$("contractAddressDisplay").textContent = CONTRACT_ADDRESS;

// Try to show pool-wide stats even before the wallet connects, if a
// browser wallet provider is present to read from.
if (window.ethereum) {
  provider = new ethers.BrowserProvider(window.ethereum);
  refreshPoolStats().catch(() => {});
}

// Periodically refresh so interest accrual / health factor stay current.
setInterval(() => {
  if (provider) refreshAll().catch(() => {});
}, 15000);

// ---------------------------------------------------------------------
// Live ETH price ticker (CoinGecko) — purely informational, works
// whether or not a wallet is connected.
// ---------------------------------------------------------------------

async function refreshEthPrice() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true"
    );
    if (!res.ok) throw new Error("price fetch failed");
    const data = await res.json();
    const price = data.ethereum?.usd;
    const change = data.ethereum?.usd_24h_change;
    if (typeof price !== "number") throw new Error("unexpected price response");

    $("ethTickerPrice").textContent =
      "$" + price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const changeEl = $("ethTickerChange");
    if (typeof change === "number") {
      const sign = change >= 0 ? "+" : "";
      changeEl.textContent = sign + change.toFixed(2) + "%";
      changeEl.className = "eth-ticker__change " + (change >= 0 ? "is-up" : "is-down");
    } else {
      changeEl.textContent = "";
      changeEl.className = "eth-ticker__change";
    }
  } catch (err) {
    console.error("ETH price fetch failed:", err);
    // Leave whatever was last successfully shown rather than blanking it
    // out on a single failed/rate-limited request.
  }
}

refreshEthPrice();
setInterval(refreshEthPrice, 60000); // CoinGecko's free tier is rate-limited; once a minute is safe
