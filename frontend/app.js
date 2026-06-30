const CONTRACT_ADDRESS   = "0xFf3b38A202D133B8a9e6a6A527Fbcb4Dd7203780";
const SUPPLY_NFT_ADDRESS = "0xD710B45547A83A662E869041bdDce0515fEe33F2";
const LOAN_NFT_ADDRESS   = "0xCa78201B5690A0CfcE352710b3E9d4eB7ae210D3";

// -----------------------------------------------------------------------
// ABIs
// -----------------------------------------------------------------------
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
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "SafeERC20FailedOperation",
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
        "indexed": true,
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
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
        "indexed": true,
        "internalType": "address",
        "name": "token",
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
        "name": "token",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "priceFeed",
        "type": "address"
      },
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
    "name": "CollateralListed",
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
        "indexed": true,
        "internalType": "address",
        "name": "token",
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
        "indexed": true,
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "collateralToken",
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
        "name": "payer",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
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
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "tokenId",
        "type": "uint256"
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
        "indexed": true,
        "internalType": "uint256",
        "name": "tokenId",
        "type": "uint256"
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
    "name": "ETH",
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
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "_accountTotalDebt",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "totalDebt",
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
    "outputs": [
      {
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
      }
    ],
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
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "collateralAmount",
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
    "name": "collateralConfigs",
    "outputs": [
      {
        "internalType": "bool",
        "name": "listed",
        "type": "bool"
      },
      {
        "internalType": "contract IPriceFeed",
        "name": "priceFeed",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "tokenDecimals",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "ltvBps",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "liquidationThresholdBps",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "liquidationBonusBps",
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
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "collateralPositionId",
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
    "name": "collateralPositionNFT",
    "outputs": [
      {
        "internalType": "contract CollateralPositionNFT",
        "name": "",
        "type": "address"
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
      },
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "collateralValueInEth",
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
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
      }
    ],
    "name": "currentLoanDebt",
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
    "name": "depositCollateralEth",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "depositCollateralToken",
    "outputs": [],
    "stateMutability": "nonpayable",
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
    "name": "getAccountSummary",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "totalCollateralValueEth",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "totalDebt",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "borrowPowerEth",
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
    "name": "getUserCollateralTokens",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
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
    "name": "getUserLoanIds",
    "outputs": [
      {
        "internalType": "uint256[]",
        "name": "",
        "type": "uint256[]"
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
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "collateralToken",
        "type": "address"
      }
    ],
    "name": "liquidate",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "priceFeed",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "tokenDecimals",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "ltvBps",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "liquidationThresholdBps",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "liquidationBonusBps",
        "type": "uint256"
      }
    ],
    "name": "listCollateral",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "listedCollateralTokens",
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
    "name": "loanPositionNFT",
    "outputs": [
      {
        "internalType": "contract LoanPositionNFT",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "loans",
    "outputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "principal",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "interestIndexSnapshot",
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
    "inputs": [
      {
        "internalType": "uint256",
        "name": "loanId",
        "type": "uint256"
      }
    ],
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
    "outputs": [
      {
        "internalType": "uint256",
        "name": "tokenId",
        "type": "uint256"
      }
    ],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "supplyPositionNFT",
    "outputs": [
      {
        "internalType": "contract SupplyPositionNFT",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "supplyPositions",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "shares",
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
    "name": "totalCollateralEth",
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
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "userCollateralTokenList",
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
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "userLoanIds",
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
        "name": "tokenId",
        "type": "uint256"
      },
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
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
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

const ERC721_ABI = [
  {"inputs":[{"internalType":"address","name":"owner","type":"address"}],"name":"balanceOf","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"internalType":"address","name":"owner","type":"address"},{"internalType":"uint256","name":"index","type":"uint256"}],"name":"tokenOfOwnerByIndex","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"internalType":"uint256","name":"tokenId","type":"uint256"}],"name":"ownerOf","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"}
];

const ERC20_ABI = [
  {"inputs":[{"internalType":"address","name":"spender","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"approve","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"},
  {"inputs":[{"internalType":"address","name":"account","type":"address"}],"name":"balanceOf","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[],"name":"decimals","outputs":[{"internalType":"uint8","name":"","type":"uint8"}],"stateMutability":"view","type":"function"},
  {"inputs":[],"name":"symbol","outputs":[{"internalType":"string","name":"","type":"string"}],"stateMutability":"view","type":"function"}
];

// -----------------------------------------------------------------------
// State
// -----------------------------------------------------------------------
let provider, signer, userAddress, pool, supplyNft, loanNft;
let userSupplyPositions = []; // [{ tokenId, shares, ethValue }]
let userLoanPositions   = []; // [{ loanId, debt }]
let userCollateralTokens = []; // [address]

const $ = id => document.getElementById(id);
const ETH_ZERO = "0x0000000000000000000000000000000000000000";

function fmt(wei, decimals = 4) {
  return Number(ethers.formatEther(wei)).toFixed(decimals);
}

function fmtToken(raw, decimals) {
  return (Number(raw) / 10 ** decimals).toFixed(4);
}

function shortAddr(addr) {
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}

// -----------------------------------------------------------------------
// Status helpers
// -----------------------------------------------------------------------
function setStatus(msg, kind = "", id = "txStatus") {
  const el = $(id);
  el.textContent = msg;
  el.className = "tx-status" + (kind ? " is-" + kind : "");
}

function requirePool(id = "txStatus") {
  if (!pool) { setStatus("Connect your wallet first.", "error", id); return false; }
  return true;
}

async function runTx(fn, pending, success, id = "txStatus") {
  if (!requirePool(id)) return;
  try {
    setStatus(pending, "", id);
    const tx = await fn();
    setStatus("Waiting for confirmation… (" + tx.hash.slice(0, 10) + "…)", "", id);
    await tx.wait();
    setStatus(success, "success", id);
    await refreshAll();
  } catch (err) {
    console.error(err);
    setStatus("Failed: " + (err.reason || err.shortMessage || err.message || err), "error", id);
  }
}

// -----------------------------------------------------------------------
// Wallet modal
// -----------------------------------------------------------------------
const overlay   = $("walletWarningOverlay");
const btnOk     = $("walletWarningConfirm");
const btnCancel = $("walletWarningCancel");
let   ackd      = false;

function openModal()  { overlay.hidden = false; btnOk.focus(); document.addEventListener("keydown", onEsc); }
function closeModal() { overlay.hidden = true;  document.removeEventListener("keydown", onEsc); $("connectBtn").focus(); }
function onEsc(e)     { if (e.key === "Escape") closeModal(); }

btnOk.addEventListener("click",    () => { ackd = true; closeModal(); connectWallet(); });
btnCancel.addEventListener("click", closeModal);
overlay.addEventListener("click",   e => { if (e.target === overlay) closeModal(); });

$("connectBtn").addEventListener("click", () => ackd ? connectWallet() : openModal());

// -----------------------------------------------------------------------
// Connect wallet
// -----------------------------------------------------------------------
async function connectWallet() {
  if (!window.ethereum) { setStatus("No wallet found. Install MetaMask.", "error"); return; }
  try {
    provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    signer      = await provider.getSigner();
    userAddress = await signer.getAddress();

    pool     = new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, signer);
    supplyNft = new ethers.Contract(SUPPLY_NFT_ADDRESS, ERC721_ABI, signer);
    loanNft   = new ethers.Contract(LOAN_NFT_ADDRESS,   ERC721_ABI, signer);

    const network = await provider.getNetwork();
    $("networkBadge").textContent = "Connected: " + shortAddr(userAddress);
    $("networkBadge").classList.add("badge--connected");
    $("networkNameDisplay").textContent = network.name + " (chainId " + network.chainId + ")";
    $("connectBtn").textContent = "Connected";
    $("connectBtn").disabled = true;

    window.ethereum.on("accountsChanged", () => location.reload());
    window.ethereum.on("chainChanged",    () => location.reload());

    await refreshAll();
    setStatus("Wallet connected.", "success");
  } catch (err) {
    console.error(err);
    setStatus("Connection failed: " + (err.message || err), "error");
  }
}

// -----------------------------------------------------------------------
// Pool-wide stats (readable without wallet)
// -----------------------------------------------------------------------
async function refreshPoolStats() {
  const r = pool || new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, provider);
  if (!r) return;
  try {
    const [cash, borrows, borrowApy, supplyApy, util, reserves] = await Promise.all([
      r.totalCash(), r.totalBorrows(),
      r.currentBorrowRatePerYear(), r.currentSupplyRatePerYear(),
      r.utilizationRate(), r.totalReserves()
    ]);
    $("statTotalSupplied").textContent = fmt(cash + borrows) + " ETH";
    $("statTotalBorrowed").textContent = fmt(borrows) + " ETH";
    $("statUtilization").textContent   = (Number(util) / 1e16).toFixed(2) + "%";
    $("statSupplyApy").textContent     = (Number(supplyApy) / 1e16).toFixed(2) + "%";
    $("statBorrowApy").textContent     = (Number(borrowApy) / 1e16).toFixed(2) + "%";
    $("statReserves").textContent      = fmt(reserves) + " ETH";
  } catch {}
}

// -----------------------------------------------------------------------
// User positions
// -----------------------------------------------------------------------
async function refreshUserPositions() {
  if (!pool || !userAddress) return;

  // --- Account summary ---
  const s = await pool.getAccountSummary(userAddress);
  $("posCollateral").textContent  = fmt(s.totalCollateralValueEth) + " ETH";
  $("posDebt").textContent        = fmt(s.totalDebt) + " ETH";
  $("posMaxBorrow").textContent   = fmt(s.maxBorrowable) + " ETH";
  updateGauge(s.health, s.totalDebt);

  // --- Supply positions ---
  userSupplyPositions = [];
  const supplyBal = Number(await supplyNft.balanceOf(userAddress));
  $("posSupplyCount").textContent = supplyBal;
  const rate = await pool.exchangeRateStored();

  for (let i = 0; i < supplyBal; i++) {
    const tokenId = await supplyNft.tokenOfOwnerByIndex(userAddress, i);
    const shares  = await pool.supplyPositions(tokenId);
    const ethVal  = (shares * rate) / ethers.parseEther("1");
    userSupplyPositions.push({ tokenId, shares, ethVal });
  }
  populateSupplyDropdown();

  // --- Loan positions ---
  userLoanPositions = [];
  const loanIds = await pool.getUserLoanIds(userAddress);
  $("posLoanCount").textContent = loanIds.length;

  for (const loanId of loanIds) {
    const debt = await pool.currentLoanDebt(loanId);
    userLoanPositions.push({ loanId, debt });
  }
  populateLoanDropdown();
  renderOpenLoansList();

  // --- Collateral tokens ---
  userCollateralTokens = await pool.getUserCollateralTokens(userAddress);
  populateCollateralWithdrawDropdown();
}

// -----------------------------------------------------------------------
// Populate dropdowns
// -----------------------------------------------------------------------
function populateSupplyDropdown() {
  const sel = $("supplyPositionSelect");
  sel.innerHTML = userSupplyPositions.length === 0
    ? '<option value="">— no supply positions yet —</option>'
    : userSupplyPositions.map(p =>
        `<option value="${p.tokenId}">Position #${p.tokenId} — ${fmt(p.ethVal)} ETH</option>`
      ).join("");
}

function populateLoanDropdown() {
  const sel = $("repayLoanSelect");
  sel.innerHTML = userLoanPositions.length === 0
    ? '<option value="">— no open loans —</option>'
    : userLoanPositions.map(l =>
        `<option value="${l.loanId}">Loan #${l.loanId} — ${fmt(l.debt)} ETH debt</option>`
      ).join("");
  updateRepayDebtDisplay();
}

function renderOpenLoansList() {
  const el = $("openLoansList");
  if (userLoanPositions.length === 0) {
    el.innerHTML = '<p class="positions-list__empty">No open loans.</p>';
    return;
  }
  el.innerHTML = userLoanPositions.map(l =>
    `<div class="position-item">
      <span class="position-item__id">Loan #${l.loanId}</span>
      <span class="position-item__value">${fmt(l.debt)} ETH</span>
    </div>`
  ).join("");
}

function populateCollateralWithdrawDropdown() {
  const sel = $("withdrawCollateralTokenSelect");
  const tokens = [ETH_ZERO, ...userCollateralTokens.filter(t => t !== ETH_ZERO)];
  sel.innerHTML = tokens.map(t =>
    `<option value="${t}">${t === ETH_ZERO ? "ETH" : shortAddr(t)}</option>`
  ).join("");
}

function updateRepayDebtDisplay() {
  const sel = $("repayLoanSelect");
  const loanId = sel.value;
  if (!loanId) { $("repayLoanDebtDisplay").textContent = "—"; return; }
  const loan = userLoanPositions.find(l => l.loanId.toString() === loanId);
  $("repayLoanDebtDisplay").textContent = loan ? fmt(loan.debt) + " ETH" : "—";
}

// -----------------------------------------------------------------------
// Health gauge
// -----------------------------------------------------------------------
function updateGauge(healthWei, debtWei) {
  if (debtWei === 0n || healthWei === ethers.MaxUint256) {
    $("gaugeValue").textContent = "∞";
    $("gaugeNeedle").style.left = "100%";
    $("gaugeHint").textContent = "No outstanding debt.";
    return;
  }
  const h = Number(healthWei) / 1e18;
  $("gaugeValue").textContent = h.toFixed(2);
  const pct = Math.max(0, Math.min(h / 2, 1)) * 100;
  $("gaugeNeedle").style.left = pct + "%";
  $("gaugeHint").textContent = h < 1
    ? "Below 1.0 — this position can be liquidated."
    : h < 1.15
      ? "Close to the liquidation threshold. Consider adding collateral or repaying."
      : "Healthy position.";
}

async function refreshAll() {
  await Promise.all([refreshPoolStats(), refreshUserPositions()]);
}

// -----------------------------------------------------------------------
// Supply
// -----------------------------------------------------------------------
$("supplyBtn").addEventListener("click", () => {
  const amt = $("supplyAmount").value;
  if (!amt || Number(amt) <= 0) return setStatus("Enter an amount.", "error");
  runTx(
    () => pool.supply({ value: ethers.parseEther(amt) }),
    "Supplying ETH…", "Supplied " + amt + " ETH — new position NFT minted."
  );
});

$("withdrawBtn").addEventListener("click", () => {
  const tokenId = $("supplyPositionSelect").value;
  const shares  = $("withdrawShares").value;
  if (!tokenId) return setStatus("Select a supply position.", "error");
  if (!shares || Number(shares) <= 0) return setStatus("Enter share amount.", "error");
  runTx(
    () => pool.withdraw(tokenId, ethers.parseEther(shares)),
    "Withdrawing…", "Withdrawn."
  );
});

// -----------------------------------------------------------------------
// Collateral
// -----------------------------------------------------------------------
$("depositCollateralEthBtn").addEventListener("click", () => {
  const amt = $("collateralEthAmount").value;
  if (!amt || Number(amt) <= 0) return setStatus("Enter an amount.", "error");
  runTx(
    () => pool.depositCollateralEth({ value: ethers.parseEther(amt) }),
    "Depositing ETH collateral…", "Deposited " + amt + " ETH as collateral."
  );
});

$("approveTokenBtn").addEventListener("click", async () => {
  if (!requirePool()) return;
  const tokenAddr = $("collateralTokenAddress").value.trim();
  const amt       = $("collateralTokenAmount").value;
  if (!ethers.isAddress(tokenAddr)) return setStatus("Enter a valid token address.", "error");
  if (!amt || Number(amt) <= 0)     return setStatus("Enter an amount.", "error");
  try {
    setStatus("Approving token spend…");
    const token    = new ethers.Contract(tokenAddr, ERC20_ABI, signer);
    const decimals = await token.decimals();
    const raw      = ethers.parseUnits(amt, decimals);
    const tx       = await token.approve(CONTRACT_ADDRESS, raw);
    setStatus("Waiting for approval confirmation…");
    await tx.wait();
    setStatus("Token approved. Now click Deposit token.", "success");
  } catch (err) {
    setStatus("Approval failed: " + (err.reason || err.message), "error");
  }
});

$("depositCollateralTokenBtn").addEventListener("click", async () => {
  if (!requirePool()) return;
  const tokenAddr = $("collateralTokenAddress").value.trim();
  const amt       = $("collateralTokenAmount").value;
  if (!ethers.isAddress(tokenAddr)) return setStatus("Enter a valid token address.", "error");
  if (!amt || Number(amt) <= 0)     return setStatus("Enter an amount.", "error");
  try {
    const token    = new ethers.Contract(tokenAddr, ERC20_ABI, signer);
    const decimals = await token.decimals();
    const raw      = ethers.parseUnits(amt, decimals);
    runTx(
      () => pool.depositCollateralToken(tokenAddr, raw),
      "Depositing token collateral…", "Token deposited as collateral."
    );
  } catch (err) {
    setStatus("Failed: " + (err.message || err), "error");
  }
});

$("withdrawCollateralBtn").addEventListener("click", () => {
  const token = $("withdrawCollateralTokenSelect").value;
  const amt   = $("withdrawCollateralAmount").value;
  if (!amt || Number(amt) <= 0) return setStatus("Enter an amount.", "error");

  const isEth = token === ETH_ZERO;
  runTx(
    isEth
      ? () => pool.withdrawCollateral(ETH_ZERO, ethers.parseEther(amt))
      : async () => {
          const erc20    = new ethers.Contract(token, ERC20_ABI, provider);
          const decimals = await erc20.decimals();
          return pool.withdrawCollateral(token, ethers.parseUnits(amt, decimals));
        },
    "Withdrawing collateral…", "Collateral withdrawn."
  );
});

// -----------------------------------------------------------------------
// Borrow
// -----------------------------------------------------------------------
$("borrowBtn").addEventListener("click", () => {
  const amt = $("borrowAmount").value;
  if (!amt || Number(amt) <= 0) return setStatus("Enter an amount.", "error");
  runTx(
    () => pool.borrow(ethers.parseEther(amt)),
    "Borrowing…", "Borrowed " + amt + " ETH — new loan NFT minted."
  );
});

// -----------------------------------------------------------------------
// Repay
// -----------------------------------------------------------------------
$("repayLoanSelect").addEventListener("change", updateRepayDebtDisplay);

$("repayMaxBtn").addEventListener("click", () => {
  const loanId = $("repayLoanSelect").value;
  if (!loanId) return;
  const loan = userLoanPositions.find(l => l.loanId.toString() === loanId);
  if (loan) $("repayAmount").value = fmt(loan.debt, 6);
});

$("repayBtn").addEventListener("click", () => {
  const loanId = $("repayLoanSelect").value;
  const amt    = $("repayAmount").value;
  if (!loanId) return setStatus("Select a loan.", "error");
  if (!amt || Number(amt) <= 0) return setStatus("Enter an amount.", "error");
  runTx(
    () => pool.repay(loanId, { value: ethers.parseEther(amt) }),
    "Repaying loan #" + loanId + "…", "Repaid."
  );
});

// -----------------------------------------------------------------------
// Liquidate
// -----------------------------------------------------------------------
$("checkHealthBtn").addEventListener("click", async () => {
  const addr = $("liquidateAddress").value.trim();
  if (!ethers.isAddress(addr)) return setStatus("Enter a valid address.", "error", "liquidateTxStatus");

  try {
    const r = pool || new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, provider);
    const health   = await r.healthFactor(addr);
    const loanIds  = await r.getUserLoanIds(addr);
    const collTokens = await r.getUserCollateralTokens(addr);

    $("liquidateHealthDisplay").textContent =
      health === ethers.MaxUint256 ? "∞ (no debt)" : (Number(health) / 1e18).toFixed(3);

    // Populate loan dropdown for this borrower
    const loanSel = $("liquidateLoanSelect");
    if (loanIds.length === 0) {
      loanSel.innerHTML = '<option value="">— no open loans —</option>';
      $("liquidateLoanDebtDisplay").textContent = "—";
    } else {
      const debts = await Promise.all(loanIds.map(id => r.currentLoanDebt(id)));
      loanSel.innerHTML = loanIds.map((id, i) =>
        `<option value="${id}">Loan #${id} — ${fmt(debts[i])} ETH</option>`
      ).join("");
      $("liquidateLoanDebtDisplay").textContent = fmt(debts[0]) + " ETH";
    }

    // Populate collateral asset dropdown for this borrower
    const colSel = $("liquidateCollateralSelect");
    const tokens = [ETH_ZERO, ...collTokens.filter(t => t !== ETH_ZERO)];
    colSel.innerHTML = tokens.map(t =>
      `<option value="${t}">${t === ETH_ZERO ? "ETH" : shortAddr(t)}</option>`
    ).join("");

  } catch (err) {
    setStatus("Couldn't load borrower data: " + (err.message || err), "error", "liquidateTxStatus");
  }
});

$("liquidateLoanSelect").addEventListener("change", async () => {
  const loanId = $("liquidateLoanSelect").value;
  if (!loanId) { $("liquidateLoanDebtDisplay").textContent = "—"; return; }
  try {
    const r = pool || new ethers.Contract(CONTRACT_ADDRESS, LENDING_POOL_ABI, provider);
    const debt = await r.currentLoanDebt(loanId);
    $("liquidateLoanDebtDisplay").textContent = fmt(debt) + " ETH";
  } catch {}
});

$("liquidateBtn").addEventListener("click", () => {
  const loanId = $("liquidateLoanSelect").value;
  const colTok = $("liquidateCollateralSelect").value;
  const amt    = $("liquidateAmount").value;
  if (!loanId) return setStatus("Select a loan.", "error", "liquidateTxStatus");
  if (!colTok) return setStatus("Select a collateral asset.", "error", "liquidateTxStatus");
  if (!amt || Number(amt) <= 0) return setStatus("Enter an amount.", "error", "liquidateTxStatus");
  runTx(
    () => pool.liquidate(loanId, colTok, { value: ethers.parseEther(amt) }),
    "Liquidating loan #" + loanId + "…",
    "Liquidation complete.",
    "liquidateTxStatus"
  );
});

// -----------------------------------------------------------------------
// Tabs
// -----------------------------------------------------------------------
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => { t.classList.remove("is-active"); t.setAttribute("aria-selected","false"); });
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("is-active"));
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected","true");
    document.querySelector(`.panel[data-panel="${tab.dataset.tab}"]`).classList.add("is-active");
  });
});

// -----------------------------------------------------------------------
// Init
// -----------------------------------------------------------------------
$("contractAddressDisplay").textContent = CONTRACT_ADDRESS;

if (window.ethereum) {
  provider = new ethers.BrowserProvider(window.ethereum);
  refreshPoolStats().catch(() => {});
}

setInterval(() => { if (provider) refreshAll().catch(() => {}); }, 15000);

// -----------------------------------------------------------------------
// Live ETH price (CoinGecko)
// -----------------------------------------------------------------------
async function refreshEthPrice() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true"
    );
    if (!res.ok) throw new Error("failed");
    const data   = await res.json();
    const price  = data.ethereum?.usd;
    const change = data.ethereum?.usd_24h_change;
    if (typeof price !== "number") throw new Error("bad data");

    $("ethTickerPrice").textContent = "$" + price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const el = $("ethTickerChange");
    if (typeof change === "number") {
      el.textContent = (change >= 0 ? "+" : "") + change.toFixed(2) + "%";
      el.className   = "eth-ticker__change " + (change >= 0 ? "is-up" : "is-down");
    }
  } catch {}
}

refreshEthPrice();
setInterval(refreshEthPrice, 60000);