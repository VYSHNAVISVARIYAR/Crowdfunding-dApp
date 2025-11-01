// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RewardToken
 * @dev ERC20 token issued to campaign contributors as proof of participation
 */
contract RewardToken is ERC20, Ownable {
    mapping(address => mapping(uint256 => uint256)) public userCampaignTokens;
    
    event TokensIssued(address indexed user, uint256 indexed campaignId, uint256 amount);

    constructor() ERC20("CrowdFund Reward Token", "CFRT") Ownable(msg.sender) {}

    /**
     * @dev Mints reward tokens to a contributor
     * @param to Address of the contributor
     * @param campaignId ID of the campaign
     * @param amount Amount of tokens to mint
     */
    function issueReward(address to, uint256 campaignId, uint256 amount) external onlyOwner {
        require(to != address(0), "Invalid address");
        require(amount > 0, "Amount must be positive");
        
        _mint(to, amount);
        userCampaignTokens[to][campaignId] += amount;
        
        emit TokensIssued(to, campaignId, amount);
    }

    /**
     * @dev Returns the tokens earned by a user for a specific campaign
     */
    function getUserCampaignTokens(address user, uint256 campaignId) external view returns (uint256) {
        return userCampaignTokens[user][campaignId];
    }
}
