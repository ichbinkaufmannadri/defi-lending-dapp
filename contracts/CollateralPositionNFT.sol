// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/**
 * @title CollateralPositionNFT
 * @notice One NFT per (user, collateral asset) pair, minted lazily on a
 *         user's first deposit of that asset. Later deposits/withdrawals
 *         of the SAME asset just update the underlying balance in
 *         LendingPool — no new NFT gets minted, "renewing" this one's
 *         status instead, exactly as requested.
 *
 *         DELIBERATELY NON-TRANSFERABLE. Collateral-withdrawal rights and
 *         liquidation exposure are tied to the depositor's address, not to
 *         whoever holds an NFT — making this transferable would let
 *         someone accidentally (or maliciously, via a phishing transfer)
 *         hand away control of collateral backing their own open loans,
 *         instantly stranding themselves. There's no legitimate use case
 *         that needs this to move, only a footgun if it does.
 */
contract CollateralPositionNFT is ERC721 {
    address public immutable pool;
    uint256 public nextId = 1;

    modifier onlyPool() {
        require(msg.sender == pool, "CollateralPositionNFT: caller is not the pool");
        _;
    }

    constructor(address _pool) ERC721("Vault Collateral Position", "VAULT-COLLAT") {
        pool = _pool;
    }

    function mint(address to) external onlyPool returns (uint256 tokenId) {
        tokenId = nextId++;
        _safeMint(to, tokenId);
    }

    /// @dev Blocks every transfer except minting (from == address(0)) and
    ///      burning (to == address(0)), which is how OpenZeppelin's ERC721
    ///      internals route both. Any real transfer between two non-zero
    ///      addresses reverts here.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("CollateralPositionNFT: non-transferable");
        }
        return super._update(to, tokenId, auth);
    }
}
