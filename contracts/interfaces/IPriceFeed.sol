// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IPriceFeed
 * @notice Minimal price oracle interface: "how much is one whole unit of
 *         this asset worth, in wei?" Deliberately simple so it's easy to
 *         swap in a real source (e.g. a Chainlink token/ETH feed) later
 *         without changing anything in LendingPool.
 */
interface IPriceFeed {
    /// @return weiPerWholeToken The value of one whole token (i.e. 10**decimals
    ///         raw units) expressed in wei. For a token worth 0.0003 ETH,
    ///         this returns 0.0003e18 = 3e14.
    function latestPrice() external view returns (uint256 weiPerWholeToken);
}
