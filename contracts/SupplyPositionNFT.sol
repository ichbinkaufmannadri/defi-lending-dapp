// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";

/**
 * @title SupplyPositionNFT
 * @notice Minted fresh on every supply() call to LendingPool — each
 *         deposit is its own independent position with its own share
 *         count. Fully transferable: this represents a pure creditor
 *         claim (you're owed value, growing over time), exactly like
 *         selling a bond or a Uniswap V3 liquidity position. Whoever
 *         holds the NFT can withdraw it — there's no debt or liability
 *         attached, so transferring carries no hidden risk to either side.
 */
contract SupplyPositionNFT is ERC721Enumerable {
    address public immutable pool;
    uint256 public nextId = 1;

    modifier onlyPool() {
        require(msg.sender == pool, "SupplyPositionNFT: caller is not the pool");
        _;
    }

    constructor(address _pool) ERC721("Vault Supply Position", "VAULT-SUPPLY") {
        pool = _pool;
    }

    function mint(address to) external onlyPool returns (uint256 tokenId) {
        tokenId = nextId++;
        _safeMint(to, tokenId);
    }

    function burn(uint256 tokenId) external onlyPool {
        _burn(tokenId);
    }

    function ownerOfOrZero(uint256 tokenId) external view returns (address) {
        return _ownerOf(tokenId);
    }
}
