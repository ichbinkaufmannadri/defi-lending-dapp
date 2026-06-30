// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";

/**
 * @title LoanPositionNFT
 * @notice Minted fresh on every borrow() call — each loan is independent,
 *         with its own principal and its own interest-index snapshot, so a
 *         single address can hold several open loans at once.
 *
 *         Transferable, but deliberately powerless: whoever holds this NFT
 *         can show it off or trade it, but ownership of it never changes
 *         whose collateral backs the loan or who gets liquidated if it
 *         goes unhealthy. That risk is permanently tied to the address
 *         that actually opened the loan (stored immutably in LendingPool's
 *         LoanPosition struct), regardless of where this NFT ends up.
 *         Repayment itself is permissionless in LendingPool — anyone can
 *         pay down any loan by ID — so transferring this NFT doesn't even
 *         change who's allowed to repay it. There's no version of
 *         "transfer this NFT" that lets anyone dump debt onto, or seize
 *         collateral from, someone who didn't open the loan themselves.
 */
contract LoanPositionNFT is ERC721Enumerable {
    address public immutable pool;
    uint256 public nextId = 1;

    modifier onlyPool() {
        require(msg.sender == pool, "LoanPositionNFT: caller is not the pool");
        _;
    }

    constructor(address _pool) ERC721("Vault Loan Position", "VAULT-LOAN") {
        pool = _pool;
    }

    function mint(address to) external onlyPool returns (uint256 tokenId) {
        tokenId = nextId++;
        _safeMint(to, tokenId);
    }

    function burn(uint256 tokenId) external onlyPool {
        _burn(tokenId);
    }
}
