// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IPriceFeed.sol";

/**
 * @title MockPriceFeed
 * @notice TESTNET ONLY. Most ERC20 tokens you'd deploy for testing on
 *         Sepolia don't have a real Chainlink price feed, so this lets the
 *         owner manually set/update a price for a given collateral token.
 *         Implements IPriceFeed, so swapping this for a real on-chain
 *         oracle later requires no changes to LendingPool — just list the
 *         collateral with a different IPriceFeed address.
 */
contract MockPriceFeed is IPriceFeed, Ownable {
    uint256 private price; // wei per whole token
    uint256 public lastUpdated;

    event PriceUpdated(uint256 weiPerWholeToken);

    constructor(uint256 initialWeiPerWholeToken) Ownable(msg.sender) {
        price = initialWeiPerWholeToken;
        lastUpdated = block.timestamp;
    }

    function setPrice(uint256 weiPerWholeToken) external onlyOwner {
        require(weiPerWholeToken > 0, "MockPriceFeed: price must be positive");
        price = weiPerWholeToken;
        lastUpdated = block.timestamp;
        emit PriceUpdated(weiPerWholeToken);
    }

    function latestPrice() external view returns (uint256) {
        return price;
    }
}
