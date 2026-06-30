// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./interfaces/IPriceFeed.sol";
import "./CollateralPositionNFT.sol";
import "./SupplyPositionNFT.sol";
import "./LoanPositionNFT.sol";

/**
 * @title LendingPool
 * @notice Educational multi-collateral lending protocol. Borrowed/supplied
 *         liquidity is ETH only; collateral can be ETH or any ERC20 the
 *         owner lists. Every position is represented as its own NFT:
 *
 *           - CollateralPositionNFT: one per (user, collateral asset),
 *             minted on first deposit, balance renewed in place after —
 *             never re-minted. Non-transferable (see that contract for why).
 *           - SupplyPositionNFT: one per supply() call, each an independent
 *             claim on growing pool value. Fully transferable, like a bond.
 *           - LoanPositionNFT: one per borrow() call, each an independent
 *             loan with its own debt. Transferable, but ownership of it
 *             never changes whose collateral is at risk — that's bound to
 *             the original borrower permanently (see that contract).
 *
 *         Core mechanics (interest accrual, reserve factor, liquidation,
 *         the Sepolia chain lock) carry over from the single-asset version
 *         this evolved from.
 *
 * NOT AUDITED. Educational / testnet use only.
 */
contract LendingPool is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    // ---------------------------------------------------------------------
    // Constants
    // ---------------------------------------------------------------------

    uint256 private constant WAD = 1e18;
    uint256 private constant SECONDS_PER_YEAR = 365 days;
    uint256 private constant BPS = 10_000;
    uint256 private constant DUST_THRESHOLD = 1e6; // ~negligible rounding noise

    /// @notice Ethereum Sepolia's chain ID — see onlyTestnet.
    uint256 public constant ALLOWED_CHAIN_ID = 11155111;

    /// @dev Sentinel used throughout to mean "native ETH" wherever a token
    ///      address is expected, so ETH can share the same generic
    ///      collateral accounting/valuation code path as any ERC20.
    address public constant ETH = address(0);

    modifier onlyTestnet() {
        require(block.chainid == ALLOWED_CHAIN_ID, "Vault: Sepolia testnet only");
        _;
    }

    // ---------------------------------------------------------------------
    // Position NFTs (deployed once, owned/controlled by this contract)
    // ---------------------------------------------------------------------

    CollateralPositionNFT public immutable collateralPositionNFT;
    SupplyPositionNFT public immutable supplyPositionNFT;
    LoanPositionNFT public immutable loanPositionNFT;

    // ---------------------------------------------------------------------
    // Collateral configuration (per asset; ETH is listed by default)
    // ---------------------------------------------------------------------

    struct CollateralConfig {
        bool listed;
        IPriceFeed priceFeed; // unused for ETH; ETH is valued 1:1 against itself
        uint8 tokenDecimals; // 18 for ETH
        uint256 ltvBps;
        uint256 liquidationThresholdBps;
        uint256 liquidationBonusBps;
    }

    mapping(address => CollateralConfig) public collateralConfigs;
    address[] public listedCollateralTokens;

    // ---------------------------------------------------------------------
    // Interest rate model & reserve factor (shared across the whole ETH pool)
    // ---------------------------------------------------------------------

    uint256 public baseRatePerYear = 0.02e18; // 2% APR floor
    uint256 public slopePerYear = 0.18e18; // up to +18% APR at 100% utilization

    /// @notice Cut of borrower interest that goes to the protocol instead of
    ///         suppliers, in bps. Borrowers still owe their full interest
    ///         either way — see accrueInterest() and totalReserves.
    uint256 public reserveFactorBps = 1000; // 10%

    // ---------------------------------------------------------------------
    // Pool accounting (ETH liquidity)
    // ---------------------------------------------------------------------

    uint256 public totalCash;
    uint256 public totalBorrows;

    /// @notice Total ETH locked as collateral (ETH collateral only — used
    ///         solely for the ETH-balance invariant check; ERC20 collateral
    ///         is tracked via each token's own balanceOf(this) instead).
    uint256 public totalCollateralEth;

    uint256 public totalReserves;
    uint256 public totalSupplyShares;
    uint256 public borrowIndex = WAD;
    uint256 public lastAccrualTimestamp;

    // ---------------------------------------------------------------------
    // Supply positions (one per supply() call)
    // ---------------------------------------------------------------------

    struct SupplyPosition {
        uint256 shares;
    }
    mapping(uint256 => SupplyPosition) public supplyPositions;

    // ---------------------------------------------------------------------
    // Collateral positions (one per user per asset)
    // ---------------------------------------------------------------------

    mapping(address => mapping(address => uint256)) public collateralAmount; // user => token => amount
    mapping(address => mapping(address => uint256)) public collateralPositionId; // user => token => NFT id
    mapping(address => address[]) public userCollateralTokenList;
    mapping(address => mapping(address => bool)) private _hasCollateralToken;

    // ---------------------------------------------------------------------
    // Loan positions (one per borrow() call — independent debts)
    // ---------------------------------------------------------------------

    struct LoanPosition {
        address borrower; // permanently bound at creation; never changes
        uint256 principal;
        uint256 interestIndexSnapshot;
    }
    mapping(uint256 => LoanPosition) public loans;
    mapping(address => uint256[]) public userLoanIds;

    // ---------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------

    event Supplied(address indexed user, uint256 indexed tokenId, uint256 ethIn, uint256 sharesMinted);
    event Withdrawn(address indexed user, uint256 indexed tokenId, uint256 ethOut, uint256 sharesBurned);
    event CollateralDeposited(address indexed user, address indexed token, uint256 amount);
    event CollateralWithdrawn(address indexed user, address indexed token, uint256 amount);
    event Borrowed(address indexed user, uint256 indexed loanId, uint256 amount);
    event Repaid(address indexed payer, uint256 indexed loanId, uint256 amount);
    event Liquidated(
        address indexed borrower,
        address indexed liquidator,
        uint256 indexed loanId,
        address collateralToken,
        uint256 debtRepaid,
        uint256 collateralSeized
    );
    event CollateralListed(
        address indexed token,
        address priceFeed,
        uint256 ltvBps,
        uint256 liquidationThresholdBps,
        uint256 liquidationBonusBps
    );
    event InterestRateModelUpdated(uint256 baseRatePerYear, uint256 slopePerYear);
    event ReserveFactorUpdated(uint256 reserveFactorBps);
    event ReservesWithdrawn(address indexed to, uint256 amount);

    constructor() Ownable(msg.sender) {
        require(block.chainid == ALLOWED_CHAIN_ID, "Vault: deploy on Sepolia only");
        lastAccrualTimestamp = block.timestamp;

        collateralPositionNFT = new CollateralPositionNFT(address(this));
        supplyPositionNFT = new SupplyPositionNFT(address(this));
        loanPositionNFT = new LoanPositionNFT(address(this));

        // ETH is always listed as collateral, with this protocol's original
        // risk parameters.
        collateralConfigs[ETH] = CollateralConfig({
            listed: true,
            priceFeed: IPriceFeed(address(0)),
            tokenDecimals: 18,
            ltvBps: 7500,
            liquidationThresholdBps: 8000,
            liquidationBonusBps: 500
        });
        listedCollateralTokens.push(ETH);
    }

    // ---------------------------------------------------------------------
    // Interest accrual (unchanged in spirit from the single-asset version —
    // one shared floating rate across the whole ETH pool, since all loans
    // draw from and repay into the same liquidity)
    // ---------------------------------------------------------------------

    function accrueInterest() public onlyTestnet {
        uint256 elapsed = block.timestamp - lastAccrualTimestamp;
        if (elapsed == 0) return;
        if (totalBorrows == 0) {
            lastAccrualTimestamp = block.timestamp;
            return;
        }

        uint256 ratePerSecond = currentBorrowRatePerSecond();
        uint256 interestFactor = ratePerSecond * elapsed;
        uint256 interestAccumulated = (totalBorrows * interestFactor) / WAD;
        uint256 reserveCut = (interestAccumulated * reserveFactorBps) / BPS;

        totalBorrows += interestAccumulated;
        totalReserves += reserveCut;
        borrowIndex += (borrowIndex * interestFactor) / WAD;
        lastAccrualTimestamp = block.timestamp;
    }

    function utilizationRate() public view returns (uint256) {
        uint256 totalPool = totalCash + totalBorrows;
        if (totalPool == 0) return 0;
        return (totalBorrows * WAD) / totalPool;
    }

    function currentBorrowRatePerYear() public view returns (uint256) {
        return baseRatePerYear + (slopePerYear * utilizationRate()) / WAD;
    }

    function currentBorrowRatePerSecond() public view returns (uint256) {
        return currentBorrowRatePerYear() / SECONDS_PER_YEAR;
    }

    function currentSupplyRatePerYear() public view returns (uint256) {
        uint256 grossSupplyRate = (currentBorrowRatePerYear() * utilizationRate()) / WAD;
        return (grossSupplyRate * (BPS - reserveFactorBps)) / BPS;
    }

    function exchangeRateStored() public view returns (uint256) {
        if (totalSupplyShares == 0) return WAD;
        uint256 backing = totalCash + totalBorrows;
        uint256 supplierBacking = backing > totalReserves ? backing - totalReserves : 0;
        return (supplierBacking * WAD) / totalSupplyShares;
    }

    // ---------------------------------------------------------------------
    // Supply / withdraw — mints/burns SupplyPositionNFT
    // ---------------------------------------------------------------------

    function supply() external payable nonReentrant onlyTestnet returns (uint256 tokenId) {
        require(msg.value > 0, "supply: zero amount");
        accrueInterest();

        uint256 rate = exchangeRateStored();
        uint256 shares = (msg.value * WAD) / rate;
        require(shares > 0, "supply: amount too small");

        tokenId = supplyPositionNFT.mint(msg.sender);
        supplyPositions[tokenId] = SupplyPosition({shares: shares});
        totalSupplyShares += shares;
        totalCash += msg.value;

        emit Supplied(msg.sender, tokenId, msg.value, shares);
    }

    /// @param tokenId The SupplyPositionNFT to withdraw from.
    /// @param shareAmount How many of that position's shares to redeem.
    function withdraw(uint256 tokenId, uint256 shareAmount) external nonReentrant onlyTestnet {
        require(supplyPositionNFT.ownerOf(tokenId) == msg.sender, "withdraw: not position owner");
        SupplyPosition storage pos = supplyPositions[tokenId];
        require(shareAmount > 0 && shareAmount <= pos.shares, "withdraw: insufficient shares");
        accrueInterest();

        uint256 rate = exchangeRateStored();
        uint256 ethOut = (shareAmount * rate) / WAD;
        if (ethOut > totalCash) {
            uint256 shortfall = ethOut - totalCash;
            require(shortfall <= DUST_THRESHOLD, "withdraw: insufficient pool liquidity");
            ethOut = totalCash;
        }

        pos.shares -= shareAmount;
        totalSupplyShares -= shareAmount;
        totalCash -= ethOut;

        if (pos.shares == 0) {
            supplyPositionNFT.burn(tokenId);
            delete supplyPositions[tokenId];
        }

        (bool ok, ) = msg.sender.call{value: ethOut}("");
        require(ok, "withdraw: ETH transfer failed");

        emit Withdrawn(msg.sender, tokenId, ethOut, shareAmount);
    }

    // ---------------------------------------------------------------------
    // Collateral — mints CollateralPositionNFT lazily, renews it after
    // ---------------------------------------------------------------------

    function depositCollateralEth() external payable nonReentrant onlyTestnet {
        require(msg.value > 0, "collateral: zero amount");
        _depositCollateral(ETH, msg.value);
        totalCollateralEth += msg.value;
    }

    function depositCollateralToken(address token, uint256 amount) external nonReentrant onlyTestnet {
        require(token != ETH, "collateral: use depositCollateralEth for ETH");
        require(amount > 0, "collateral: zero amount");
        require(collateralConfigs[token].listed, "collateral: not listed");
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        _depositCollateral(token, amount);
    }

    function _depositCollateral(address token, uint256 amount) internal {
        require(collateralConfigs[token].listed, "collateral: not listed");
        if (!_hasCollateralToken[msg.sender][token]) {
            _hasCollateralToken[msg.sender][token] = true;
            userCollateralTokenList[msg.sender].push(token);
            uint256 tokenId = collateralPositionNFT.mint(msg.sender);
            collateralPositionId[msg.sender][token] = tokenId;
        }
        collateralAmount[msg.sender][token] += amount;
        emit CollateralDeposited(msg.sender, token, amount);
    }

    /// @param token ETH (address(0)) or a listed ERC20.
    function withdrawCollateral(address token, uint256 amount) external nonReentrant onlyTestnet {
        require(amount > 0 && amount <= collateralAmount[msg.sender][token], "collateral: invalid amount");
        accrueInterest();

        collateralAmount[msg.sender][token] -= amount;

        uint256 debt = _accountTotalDebt(msg.sender);
        if (debt > 0) {
            (, uint256 borrowPowerEth, ) = _accountCollateralValues(msg.sender);
            require(debt <= borrowPowerEth, "collateral: would breach LTV");
        }

        if (token == ETH) {
            totalCollateralEth -= amount;
            (bool ok, ) = msg.sender.call{value: amount}("");
            require(ok, "collateral: ETH transfer failed");
        } else {
            IERC20(token).safeTransfer(msg.sender, amount);
        }

        emit CollateralWithdrawn(msg.sender, token, amount);
    }

    // ---------------------------------------------------------------------
    // Borrow / repay — mints/burns LoanPositionNFT, one per independent loan
    // ---------------------------------------------------------------------

    function borrow(uint256 amount) external nonReentrant onlyTestnet returns (uint256 loanId) {
        require(amount > 0, "borrow: zero amount");
        require(amount <= totalCash, "borrow: insufficient pool liquidity");
        accrueInterest();

        uint256 existingDebt = _accountTotalDebt(msg.sender);
        (, uint256 borrowPowerEth, ) = _accountCollateralValues(msg.sender);
        require(existingDebt + amount <= borrowPowerEth, "borrow: exceeds LTV limit");

        loanId = loanPositionNFT.mint(msg.sender);
        loans[loanId] = LoanPosition({borrower: msg.sender, principal: amount, interestIndexSnapshot: borrowIndex});
        userLoanIds[msg.sender].push(loanId);

        totalBorrows += amount;
        totalCash -= amount;

        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "borrow: ETH transfer failed");

        emit Borrowed(msg.sender, loanId, amount);
    }

    /// @notice Repay any loan by ID — permissionless, like the rest of DeFi:
    ///         anyone can pay down anyone's debt. Doing so never changes
    ///         who holds the LoanPositionNFT or whose collateral was at risk.
    function repay(uint256 loanId) external payable nonReentrant onlyTestnet {
        require(msg.value > 0, "repay: zero amount");
        accrueInterest();
        _updateLoanSnapshot(loanId);

        LoanPosition storage loan = loans[loanId];
        uint256 debt = loan.principal;
        require(debt > 0, "repay: no outstanding debt");

        uint256 repayAmount = msg.value > debt ? debt : msg.value;
        loan.principal = debt - repayAmount;
        _reduceTotalBorrows(repayAmount);
        totalCash += repayAmount;

        if (loan.principal == 0) {
            _closeLoan(loanId);
        }

        if (msg.value > repayAmount) {
            uint256 refund = msg.value - repayAmount;
            (bool ok, ) = msg.sender.call{value: refund}("");
            require(ok, "repay: refund failed");
        }

        emit Repaid(msg.sender, loanId, repayAmount);
    }

    function currentLoanDebt(uint256 loanId) public view returns (uint256) {
        LoanPosition memory loan = loans[loanId];
        if (loan.principal == 0) return 0;
        return (loan.principal * borrowIndex) / loan.interestIndexSnapshot;
    }

    function _updateLoanSnapshot(uint256 loanId) internal {
        LoanPosition storage loan = loans[loanId];
        if (loan.principal == 0) {
            loan.interestIndexSnapshot = borrowIndex;
            return;
        }
        loan.principal = (loan.principal * borrowIndex) / loan.interestIndexSnapshot;
        loan.interestIndexSnapshot = borrowIndex;
    }

    function _closeLoan(uint256 loanId) internal {
        address borrower = loans[loanId].borrower;
        uint256[] storage ids = userLoanIds[borrower];
        for (uint256 i = 0; i < ids.length; i++) {
            if (ids[i] == loanId) {
                ids[i] = ids[ids.length - 1];
                ids.pop();
                break;
            }
        }
        loanPositionNFT.burn(loanId);
    }

    /// @dev See LendingPool's docs on _reduceTotalBorrows in the original
    ///      single-asset version: per-loan debt (index-based) and the
    ///      aggregate totalBorrows counter can diverge by a few wei due to
    ///      independent rounding paths. Clamping avoids a spurious
    ///      underflow on full repayment/liquidation.
    function _reduceTotalBorrows(uint256 amount) internal {
        totalBorrows = amount >= totalBorrows ? 0 : totalBorrows - amount;
    }

    // ---------------------------------------------------------------------
    // Cross-collateral valuation & health
    // ---------------------------------------------------------------------

    function _tokenPriceWei(address token) internal view returns (uint256) {
        if (token == ETH) return WAD;
        return collateralConfigs[token].priceFeed.latestPrice();
    }

    function collateralValueInEth(address user, address token) public view returns (uint256) {
        uint256 amount = collateralAmount[user][token];
        if (amount == 0) return 0;
        if (token == ETH) return amount;
        uint256 price = _tokenPriceWei(token);
        return (amount * price) / (10 ** collateralConfigs[token].tokenDecimals);
    }

    /// @return totalValueEth Sum of all the user's collateral, in ETH terms.
    /// @return borrowPowerEth Sum of (value * that asset's LTV) — how much
    ///         the user can borrow in total, across all their collateral.
    /// @return liquidationCollateralEth Sum of (value * that asset's
    ///         liquidation threshold) — used for the health factor.
    function _accountCollateralValues(address user)
        internal
        view
        returns (uint256 totalValueEth, uint256 borrowPowerEth, uint256 liquidationCollateralEth)
    {
        address[] memory tokens = userCollateralTokenList[user];
        for (uint256 i = 0; i < tokens.length; i++) {
            address token = tokens[i];
            CollateralConfig memory cfg = collateralConfigs[token];
            if (!cfg.listed) continue;
            uint256 valueEth = collateralValueInEth(user, token);
            if (valueEth == 0) continue;
            totalValueEth += valueEth;
            borrowPowerEth += (valueEth * cfg.ltvBps) / BPS;
            liquidationCollateralEth += (valueEth * cfg.liquidationThresholdBps) / BPS;
        }
    }

    function _accountTotalDebt(address user) public view returns (uint256 totalDebt) {
        uint256[] memory ids = userLoanIds[user];
        for (uint256 i = 0; i < ids.length; i++) {
            totalDebt += currentLoanDebt(ids[i]);
        }
    }

    /// @notice Health factor, WAD-scaled, across ALL of a user's loans and
    ///         ALL of their collateral. >= 1e18 is safe; < 1e18 is
    ///         liquidatable (loan-by-loan, via liquidate()).
    function healthFactor(address user) public view returns (uint256) {
        uint256 debt = _accountTotalDebt(user);
        if (debt == 0) return type(uint256).max;
        (, , uint256 liquidationCollateralEth) = _accountCollateralValues(user);
        return (liquidationCollateralEth * WAD) / debt;
    }

    function getUserLoanIds(address user) external view returns (uint256[] memory) {
        return userLoanIds[user];
    }

    function getUserCollateralTokens(address user) external view returns (address[] memory) {
        return userCollateralTokenList[user];
    }

    function getAccountSummary(address user)
        external
        view
        returns (uint256 totalCollateralValueEth, uint256 totalDebt, uint256 borrowPowerEth, uint256 maxBorrowable, uint256 health)
    {
        (uint256 totalValue, uint256 power, ) = _accountCollateralValues(user);
        totalCollateralValueEth = totalValue;
        borrowPowerEth = power;
        totalDebt = _accountTotalDebt(user);
        maxBorrowable = power > totalDebt ? power - totalDebt : 0;
        health = healthFactor(user);
    }

    // ---------------------------------------------------------------------
    // Liquidation
    // ---------------------------------------------------------------------

    /// @param loanId The specific unhealthy loan to liquidate.
    /// @param collateralToken Which of the borrower's collateral assets to
    ///        seize (ETH or a listed ERC20 they hold).
    function liquidate(uint256 loanId, address collateralToken) external payable nonReentrant onlyTestnet {
        accrueInterest();
        _updateLoanSnapshot(loanId);

        LoanPosition storage loan = loans[loanId];
        address borrower = loan.borrower;
        require(borrower != address(0), "liquidate: loan does not exist");
        require(healthFactor(borrower) < WAD, "liquidate: position is healthy");

        uint256 debt = loan.principal;
        require(debt > 0, "liquidate: no debt");
        require(msg.value > 0, "liquidate: zero amount");

        CollateralConfig memory cfg = collateralConfigs[collateralToken];
        require(cfg.listed, "liquidate: collateral not listed");
        require(collateralAmount[borrower][collateralToken] > 0, "liquidate: borrower holds none of that asset");

        uint256 repayAmount = msg.value > debt ? debt : msg.value;

        // Borrowed asset is always ETH, so repayAmount IS the ETH value repaid.
        uint256 seizeValueEth = (repayAmount * (BPS + cfg.liquidationBonusBps)) / BPS;
        uint256 collateralSeized = collateralToken == ETH
            ? seizeValueEth
            : (seizeValueEth * (10 ** cfg.tokenDecimals)) / _tokenPriceWei(collateralToken);

        if (collateralSeized > collateralAmount[borrower][collateralToken]) {
            collateralSeized = collateralAmount[borrower][collateralToken];
        }

        loan.principal = debt - repayAmount;
        _reduceTotalBorrows(repayAmount);
        totalCash += repayAmount;

        collateralAmount[borrower][collateralToken] -= collateralSeized;
        if (collateralToken == ETH) {
            totalCollateralEth -= collateralSeized;
        }

        if (loan.principal == 0) {
            _closeLoan(loanId);
        }

        if (msg.value > repayAmount) {
            uint256 refund = msg.value - repayAmount;
            (bool refundOk, ) = msg.sender.call{value: refund}("");
            require(refundOk, "liquidate: refund failed");
        }

        if (collateralToken == ETH) {
            (bool ok, ) = msg.sender.call{value: collateralSeized}("");
            require(ok, "liquidate: collateral transfer failed");
        } else {
            IERC20(collateralToken).safeTransfer(msg.sender, collateralSeized);
        }

        emit Liquidated(borrower, msg.sender, loanId, collateralToken, repayAmount, collateralSeized);
    }

    // ---------------------------------------------------------------------
    // Admin
    // ---------------------------------------------------------------------

    /// @notice List a new ERC20 as collateral, or update an already-listed
    ///         asset's (including ETH's) risk parameters.
    /// @param token ETH (address(0)) or an ERC20 address.
    /// @param priceFeed An IPriceFeed for this token. Ignored for ETH.
    /// @param tokenDecimals This token's decimals(). Ignored for ETH (forced 18).
    function listCollateral(
        address token,
        address priceFeed,
        uint8 tokenDecimals,
        uint256 ltvBps,
        uint256 liquidationThresholdBps,
        uint256 liquidationBonusBps
    ) external onlyOwner onlyTestnet {
        require(ltvBps > 0 && ltvBps <= 9000, "ltv out of range");
        require(liquidationThresholdBps >= ltvBps && liquidationThresholdBps <= 9500, "threshold out of range");
        require(liquidationBonusBps <= 2000, "bonus too high");

        if (token == ETH) {
            tokenDecimals = 18;
        } else {
            require(priceFeed != address(0), "price feed required for ERC20 collateral");
        }

        if (!collateralConfigs[token].listed) {
            listedCollateralTokens.push(token);
        }

        collateralConfigs[token] = CollateralConfig({
            listed: true,
            priceFeed: IPriceFeed(priceFeed),
            tokenDecimals: tokenDecimals,
            ltvBps: ltvBps,
            liquidationThresholdBps: liquidationThresholdBps,
            liquidationBonusBps: liquidationBonusBps
        });

        emit CollateralListed(token, priceFeed, ltvBps, liquidationThresholdBps, liquidationBonusBps);
    }

    function setInterestRateModel(uint256 _baseRatePerYear, uint256 _slopePerYear) external onlyOwner onlyTestnet {
        require(_baseRatePerYear <= 0.1e18, "base rate too high");
        require(_slopePerYear <= 1e18, "slope too high");
        accrueInterest();
        baseRatePerYear = _baseRatePerYear;
        slopePerYear = _slopePerYear;
        emit InterestRateModelUpdated(_baseRatePerYear, _slopePerYear);
    }

    function setReserveFactor(uint256 _reserveFactorBps) external onlyOwner onlyTestnet {
        require(_reserveFactorBps <= 5000, "reserve factor too high");
        accrueInterest();
        reserveFactorBps = _reserveFactorBps;
        emit ReserveFactorUpdated(_reserveFactorBps);
    }

    function withdrawReserves(address to, uint256 amount) external onlyOwner onlyTestnet nonReentrant {
        require(to != address(0), "withdrawReserves: zero address");
        accrueInterest();
        require(amount > 0 && amount <= totalReserves, "withdrawReserves: exceeds reserves");
        require(amount <= totalCash, "withdrawReserves: insufficient pool liquidity");

        totalReserves -= amount;
        totalCash -= amount;

        (bool ok, ) = to.call{value: amount}("");
        require(ok, "withdrawReserves: ETH transfer failed");

        emit ReservesWithdrawn(to, amount);
    }

    /// @dev Sanity check, useful in tests: contract's real ETH balance
    ///      should equal cash (lendable liquidity) + ETH collateral. ERC20
    ///      collateral lives in that token's own balanceOf(this) instead.
    function invariantCheck() external view returns (bool) {
        return address(this).balance == totalCash + totalCollateralEth;
    }

    receive() external payable {
        revert("send ETH via supply() or depositCollateralEth()");
    }
}
