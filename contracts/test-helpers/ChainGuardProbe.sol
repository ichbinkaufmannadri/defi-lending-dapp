// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title ChainGuardProbe
 * @notice TEST-ONLY helper. Not part of the protocol, not deployed anywhere
 *         real. Hardhat's local simulated network can't have its chain ID
 *         flipped mid-test-run, so this isolates the exact one-line guard
 *         pattern used in LendingPool's constructor (`require(block.chainid
 *         == ALLOWED_CHAIN_ID, ...)`) into its own contract with a
 *         constructor-supplied expected chain ID. Deploying it with a
 *         mismatched value proves the guard logic itself correctly reverts,
 *         independent of which chain the test happens to be running on.
 */
contract ChainGuardProbe {
    constructor(uint256 expectedChainId) {
        require(block.chainid == expectedChainId, "ChainGuardProbe: wrong chain");
    }
}
