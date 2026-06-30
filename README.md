# Vault — A Multi-Collateral Lending Protocol with NFT Positions

An educational DeFi lending protocol on Ethereum. Every position — every
supply, every loan, every collateral deposit — is its own on-chain NFT
rather than just a number in a balance mapping. You can:

- **Supply** ETH to the pool and earn interest paid by borrowers — each
  supply mints a transferable `SupplyPositionNFT`
- **Deposit collateral** in ETH *or any ERC20 the owner has listed*, each
  asset tracked as its own non-transferable `CollateralPositionNFT`
- **Borrow** ETH against your total collateral value — each borrow mints an
  independent `LoanPositionNFT`, so you can hold several open loans at once
- **Repay** any loan by ID — repayment is permissionless, like the rest of
  this protocol; anyone can pay down anyone's debt
- **Liquidate** an unhealthy loan, choosing which of the borrower's
  collateral assets to seize, earning a bonus on top
- **(Platform owner)** earn a 10% cut of all borrower interest, withdrawable
  at any time

It uses the same core mechanics as real protocols like Aave/Compound: a
shared ETH liquidity pool, a utilization-based interest rate, and an
interest-index system so debt accrues without per-block updates. What's
different from a typical pool is that **positions are discrete, ownable,
tradeable NFTs** instead of fungible balances — closer to how Uniswap V3
liquidity positions work than how Aave/Compound usually do it.

> ⚠️ **Not audited.** This is for learning and testnets only. Don't deploy
> it to mainnet with real funds without a professional security audit.

---

## Why NFTs, and what each one actually controls

This is the most important design decision in the whole contract, so it's
worth being precise about what transferring each NFT does and doesn't do:

| NFT | Transferable? | What ownership controls |
|---|---|---|
| `SupplyPositionNFT` | ✅ Yes | Who can withdraw that position's ETH. A pure creditor claim — like selling a bond. No risk either way. |
| `LoanPositionNFT` | ✅ Yes | **Nothing risk-related.** It's a real, tradeable artifact representing "this loan exists," but whose collateral is at risk and who gets liquidated is permanently bound to whoever originally opened the loan — never the current NFT holder. Repayment is permissionless anyway (anyone can repay any loan by ID), so transferring this NFT can't be used to dump debt on someone or force any obligation onto them. |
| `CollateralPositionNFT` | ❌ No | Deliberately non-transferable. Collateral-withdrawal rights and liquidation exposure are tied to the depositor's address. Making this transferable would let someone accidentally (or via a phishing transfer) hand away control of collateral backing their own open loans — a pure footgun with no upside. |

One `CollateralPositionNFT` exists **per (user, asset)** pair — minted on
your first deposit of that asset, then *renewed in place* (balance just
updates) on every later deposit or withdrawal of that same asset. Depositing
a second, different asset mints a separate NFT for that one.

---

## Project structure

```
defi-lending-dapp/
├── contracts/
│   ├── LendingPool.sol            # the protocol
│   ├── SupplyPositionNFT.sol      # transferable, per supply()
│   ├── LoanPositionNFT.sol        # transferable but powerless, per borrow()
│   ├── CollateralPositionNFT.sol  # non-transferable, per (user, asset)
│   ├── MockPriceFeed.sol          # owner-settable price, for testnet ERC20s
│   ├── MockERC20.sol              # simple faucet token, for testing collateral
│   ├── interfaces/IPriceFeed.sol  # swap in a real oracle later, no other changes needed
│   └── test-helpers/ChainGuardProbe.sol
├── test/                          # 34 tests across 6 files
├── scripts/deploy.js
├── frontend/                      # ⚠️ see "Frontend status" below
├── hardhat.config.js
└── .env.example
```

---

## ⚠️ Frontend status

The `frontend/` folder was built for the *previous* version of this
contract (single fungible balances, ETH-only collateral). This rewrite
changed the ABI completely — `supply()` now returns a token ID, `borrow()`
returns a loan ID, `repay()`/`withdraw()`/`liquidate()` all take an ID
parameter, and there's a whole multi-collateral listing system that didn't
exist before. **The existing frontend will not work against this contract
without a rewrite** to handle position-by-ID rather than simple balances.
That's a separate, substantial piece of work — ask if you'd like it done.

---

## 1. Setup

```bash
cd defi-lending-dapp
npm install
```

## 2. Run the tests

```bash
npx hardhat test
```

34 tests across 6 files: supply/withdraw, multi-collateral, independent
loans, NFT transferability rules, liquidation, the reserve factor, and the
Sepolia chain lock.

(If your network blocks `binaries.soliditylang.org`, use the included
fallback: `node verify-compile.js` then `npx hardhat test --no-compile`.
On a normal connection, `npx hardhat compile` just works.)

## 3. Try it on a local blockchain first

```bash
npx hardhat node          # terminal 1
npx hardhat run scripts/deploy.js --network localhost   # terminal 2
```

## 4. Deploy to Sepolia

**a.** Get a free RPC URL from [Alchemy](https://www.alchemy.com) or
[Infura](https://www.infura.io) (create an app on Ethereum Sepolia).

**b.** Create a *test* wallet in MetaMask (never one holding real funds),
switch it to Sepolia, and export its private key.

**c.** Get free Sepolia ETH from a faucet, e.g.
[Alchemy's Sepolia faucet](https://www.alchemy.com/faucets/ethereum-sepolia).

**d.** Set the RPC URL, then choose how you want to provide the private key:

```bash
cp .env.example .env
# edit .env, set SEPOLIA_RPC_URL=...
```

- **Convenient:** also set `PRIVATE_KEY=...` in `.env`. Fine for a
  disposable test wallet, but it's a plaintext file sitting on disk.
- **Nothing persisted:** leave `PRIVATE_KEY` blank in `.env` (or skip the
  `.env` file for the key entirely). The deploy scripts detect there's no
  configured account and prompt for it interactively instead — input is
  masked as you type, and it's never written to disk or shell history:
  ```
  No account configured for network "sepolia".
  Enter your testnet wallet's private key (input hidden): ****************************************************************
  ```

Either way, then run:
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

---

## How it works

### Supplying

`supply()` is payable; you get back a `tokenId` and the
`SupplyPositionNFT` is minted to you. Each call is independent — supply
three times, get three NFTs, each with its own share count. Call
`withdraw(tokenId, shareAmount)` to redeem shares back into ETH (plus
whatever interest accrued); whoever currently owns that NFT can call this,
even if they bought/received it from someone else.

### Collateral

`depositCollateralEth()` (payable) or `depositCollateralToken(token,
amount)` for any listed ERC20. First deposit of a given asset mints you a
`CollateralPositionNFT` for that asset; every later deposit or
`withdrawCollateral(token, amount)` just updates the balance — same NFT,
"renewed." A user can hold multiple `CollateralPositionNFT`s, one per
distinct asset they've deposited.

Your total borrowing power is the sum across **all** your collateral
assets, each weighted by its own LTV:

```
borrowPower = Σ (collateralValueInEth(asset) × asset.ltvBps / 10000)
```

### Borrowing — independent loans

`borrow(amount)` mints a fresh `LoanPositionNFT` with its own principal and
its own snapshot of the shared interest-rate index. **You can have several
open loans at once** — each tracked, accrued, and repaid completely
independently. Total debt for LTV/health-factor purposes is the sum across
all your open loans.

`repay(loanId)` is payable and permissionless — pay down any loan by ID,
yours or someone else's. Fully repaying a loan burns its NFT and removes it
from that borrower's active loan list.

### Health factor & liquidation

```
healthFactor = Σ(collateralValue(asset) × asset.liquidationThresholdBps) / totalDebt
```

Below 1.0 (across *all* of a borrower's loans and collateral combined),
any of their individual loans becomes liquidatable.
`liquidate(loanId, collateralToken)` repays that one loan and seizes the
**liquidator's chosen** collateral asset from the borrower (plus that
asset's own liquidation bonus), capped by however much of that asset the
borrower actually holds.

### Listing new collateral

```js
await pool.listCollateral(
  tokenAddress,      // or address(0) to update ETH's own params
  priceFeedAddress,  // an IPriceFeed; ignored for ETH
  tokenDecimals,      // ignored for ETH (forced 18)
  ltvBps,             // e.g. 7000 = 70%
  liquidationThresholdBps,
  liquidationBonusBps
);
```

For real tokens with a genuine on-chain price feed, point `priceFeedAddress`
at anything implementing `IPriceFeed.latestPrice()` — including a real
Chainlink feed via a thin adapter (not included, since most Sepolia test
tokens don't have one — see `MockPriceFeed.sol` for the swappable
testnet-friendly version this ships with instead).

To try this out without hunting for a real testnet token, run
`scripts/deploy-mock-collateral.js` — it deploys a faucet ERC20 + a mock
price feed and lists it on an already-deployed pool in one shot:
```bash
POOL_ADDRESS=0xYourDeployedPool \
npx hardhat run scripts/deploy-mock-collateral.js --network sepolia
```

### Interest, reserve factor, chain lock

These all carry over unchanged from the single-asset version: one shared
floating rate (`2% + 18% × utilization`) across the whole ETH pool, a 10%
protocol reserve factor (`setReserveFactor`, `withdrawReserves`), and a
hard Sepolia-only lock (`ALLOWED_CHAIN_ID = 11155111`) checked both at
deployment and on every state-changing call.

---

## Extending this

- **A real price oracle:** implement `IPriceFeed` over a Chainlink
  `AggregatorV3Interface` (or any other on-chain source) and pass its
  address to `listCollateral` — no changes needed in `LendingPool` itself.
- **NFT metadata/images:** none of the three position NFTs implement
  `tokenURI()` beyond the ERC721 default. Adding real metadata (loan size,
  health factor, a generated image) would make them look like something in
  a wallet, not just an unnamed token ID.
- **Kinked interest rate model:** real protocols use a steeper slope above
  some "optimal" utilization (e.g. 80%). This still uses one constant slope.
- **Delisting collateral:** `listCollateral` can list or update an asset,
  but there's no way to delist one currently (e.g. if a token turns out to
  be compromised).
