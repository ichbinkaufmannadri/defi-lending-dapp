// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockERC20
 * @notice TESTNET ONLY. A simple ERC20 with a public faucet-style mint
 *         function, so you have something to actually deposit as ERC20
 *         collateral while testing — Sepolia doesn't have a universal
 *         "test USDC" you can just grab everywhere.
 */
contract MockERC20 is ERC20 {
    uint8 private immutable _decimals;

    constructor(string memory name, string memory symbol, uint8 decimals_) ERC20(name, symbol) {
        _decimals = decimals_;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    /// @notice Anyone can mint themselves test tokens. Testnet only —
    ///         this would obviously be a critical bug on mainnet.
    function faucet(uint256 amount) external {
        _mint(msg.sender, amount);
    }
}
