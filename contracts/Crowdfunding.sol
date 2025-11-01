// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./RewardToken.sol";

/**
 * @title Crowdfunding
 * @dev Decentralized crowdfunding platform with reward tokens
 */
contract Crowdfunding is Ownable, ReentrancyGuard, Pausable {
    RewardToken public rewardToken;
    
    uint256 public platformFeePercentage = 2; // 2% platform fee
    uint256 public totalCampaigns = 0;
    uint256 public totalFundsRaised = 0;
    uint256 public accumulatedFees = 0;

    enum CampaignStatus { Active, Successful, Failed, Ended }

    struct Campaign {
        uint256 id;
        address payable creator;
        string title;
        string description;
        string imageUrl;
        string category;
        uint256 fundingGoal;
        uint256 deadline;
        uint256 fundsRaised;
        uint256 contributorsCount;
        CampaignStatus status;
        bool verified;
        bool fundsWithdrawn;
    }

    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => address[]) public campaignContributors;
    mapping(address => uint256[]) public userCreatedCampaigns;
    mapping(address => uint256[]) public userSupportedCampaigns;

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        string title,
        uint256 fundingGoal,
        uint256 deadline
    );
    
    event ContributionReceived(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 rewardTokens
    );
    
    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount
    );
    
    event CampaignVerified(uint256 indexed campaignId);
    event CampaignStatusUpdated(uint256 indexed campaignId, CampaignStatus status);
    event PlatformFeeUpdated(uint256 newFee);

    modifier campaignExists(uint256 _campaignId) {
        require(_campaignId < totalCampaigns, "Campaign does not exist");
        _;
    }

    modifier onlyCreator(uint256 _campaignId) {
        require(campaigns[_campaignId].creator == msg.sender, "Only creator can call this");
        _;
    }

    constructor() Ownable(msg.sender) {
        rewardToken = new RewardToken();
    }

    /**
     * @dev Creates a new crowdfunding campaign
     */
    function createCampaign(
        string memory _title,
        string memory _description,
        string memory _imageUrl,
        string memory _category,
        uint256 _fundingGoal,
        uint256 _durationInDays
    ) external whenNotPaused returns (uint256) {
        require(_fundingGoal > 0, "Funding goal must be positive");
        require(_durationInDays > 0, "Duration must be positive");
        require(bytes(_title).length > 0, "Title cannot be empty");

        uint256 campaignId = totalCampaigns;
        uint256 deadline = block.timestamp + (_durationInDays * 1 days);

        campaigns[campaignId] = Campaign({
            id: campaignId,
            creator: payable(msg.sender),
            title: _title,
            description: _description,
            imageUrl: _imageUrl,
            category: _category,
            fundingGoal: _fundingGoal,
            deadline: deadline,
            fundsRaised: 0,
            contributorsCount: 0,
            status: CampaignStatus.Active,
            verified: false,
            fundsWithdrawn: false
        });

        userCreatedCampaigns[msg.sender].push(campaignId);
        totalCampaigns++;

        emit CampaignCreated(campaignId, msg.sender, _title, _fundingGoal, deadline);
        return campaignId;
    }

    /**
     * @dev Contribute to a campaign
     */
    function contribute(uint256 _campaignId) 
        external 
        payable 
        campaignExists(_campaignId) 
        whenNotPaused 
        nonReentrant 
    {
        Campaign storage campaign = campaigns[_campaignId];
        
        require(block.timestamp < campaign.deadline, "Campaign has ended");
        require(campaign.status == CampaignStatus.Active, "Campaign is not active");
        require(msg.value > 0, "Contribution must be positive");

        // Track first-time contributors
        if (contributions[_campaignId][msg.sender] == 0) {
            campaignContributors[_campaignId].push(msg.sender);
            campaign.contributorsCount++;
            userSupportedCampaigns[msg.sender].push(_campaignId);
        }

        contributions[_campaignId][msg.sender] += msg.value;
        campaign.fundsRaised += msg.value;
        totalFundsRaised += msg.value;

        // Issue reward tokens (1 token per 0.001 ETH contributed)
        uint256 rewardAmount = (msg.value * 1000) / 1 ether;
        if (rewardAmount > 0) {
            rewardToken.issueReward(msg.sender, _campaignId, rewardAmount);
        }

        // Auto-update status if goal is reached
        if (campaign.fundsRaised >= campaign.fundingGoal) {
            campaign.status = CampaignStatus.Successful;
            emit CampaignStatusUpdated(_campaignId, CampaignStatus.Successful);
        }

        emit ContributionReceived(_campaignId, msg.sender, msg.value, rewardAmount);
    }

    /**
     * @dev Withdraw funds from a campaign
     */
    function withdrawFunds(uint256 _campaignId) 
        external 
        campaignExists(_campaignId) 
        onlyCreator(_campaignId) 
        nonReentrant 
    {
        Campaign storage campaign = campaigns[_campaignId];
        
        require(!campaign.fundsWithdrawn, "Funds already withdrawn");
        require(campaign.fundsRaised > 0, "No funds to withdraw");

        bool canWithdraw = false;
        uint256 amountToWithdraw = 0;

        // Can withdraw if goal is met OR deadline has passed
        if (campaign.fundsRaised >= campaign.fundingGoal) {
            canWithdraw = true;
            amountToWithdraw = campaign.fundsRaised;
        } else if (block.timestamp >= campaign.deadline) {
            canWithdraw = true;
            amountToWithdraw = campaign.fundsRaised;
            if (campaign.status == CampaignStatus.Active) {
                campaign.status = CampaignStatus.Failed;
                emit CampaignStatusUpdated(_campaignId, CampaignStatus.Failed);
            }
        }

        require(canWithdraw, "Cannot withdraw yet");

        // Calculate platform fee
        uint256 fee = (amountToWithdraw * platformFeePercentage) / 100;
        uint256 creatorAmount = amountToWithdraw - fee;

        campaign.fundsWithdrawn = true;
        if (campaign.status != CampaignStatus.Failed) {
            campaign.status = CampaignStatus.Ended;
            emit CampaignStatusUpdated(_campaignId, CampaignStatus.Ended);
        }

        accumulatedFees += fee;

        // Transfer funds
        (bool success, ) = campaign.creator.call{value: creatorAmount}("");
        require(success, "Transfer failed");

        emit FundsWithdrawn(_campaignId, campaign.creator, creatorAmount);
    }

    /**
     * @dev Update campaign status (auto-called or by admin)
     */
    function updateCampaignStatus(uint256 _campaignId) 
        external 
        campaignExists(_campaignId) 
    {
        Campaign storage campaign = campaigns[_campaignId];
        
        if (block.timestamp >= campaign.deadline && campaign.status == CampaignStatus.Active) {
            if (campaign.fundsRaised >= campaign.fundingGoal) {
                campaign.status = CampaignStatus.Successful;
            } else {
                campaign.status = CampaignStatus.Failed;
            }
            emit CampaignStatusUpdated(_campaignId, campaign.status);
        }
    }

    /**
     * @dev Verify a campaign (admin only)
     */
    function verifyCampaign(uint256 _campaignId) 
        external 
        onlyOwner 
        campaignExists(_campaignId) 
    {
        campaigns[_campaignId].verified = true;
        emit CampaignVerified(_campaignId);
    }

    /**
     * @dev Update platform fee percentage (admin only)
     */
    function setPlatformFee(uint256 _feePercentage) external onlyOwner {
        require(_feePercentage <= 10, "Fee cannot exceed 10%");
        platformFeePercentage = _feePercentage;
        emit PlatformFeeUpdated(_feePercentage);
    }

    /**
     * @dev Withdraw accumulated platform fees (admin only)
     */
    function withdrawPlatformFees() external onlyOwner nonReentrant {
        require(accumulatedFees > 0, "No fees to withdraw");
        
        uint256 amount = accumulatedFees;
        accumulatedFees = 0;

        (bool success, ) = owner().call{value: amount}("");
        require(success, "Transfer failed");
    }

    /**
     * @dev Pause the contract (emergency stop)
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Get all campaigns
     */
    function getAllCampaigns() external view returns (Campaign[] memory) {
        Campaign[] memory allCampaigns = new Campaign[](totalCampaigns);
        for (uint256 i = 0; i < totalCampaigns; i++) {
            allCampaigns[i] = campaigns[i];
        }
        return allCampaigns;
    }

    /**
     * @dev Get campaigns created by a user
     */
    function getUserCreatedCampaigns(address _user) external view returns (uint256[] memory) {
        return userCreatedCampaigns[_user];
    }

    /**
     * @dev Get campaigns supported by a user
     */
    function getUserSupportedCampaigns(address _user) external view returns (uint256[] memory) {
        return userSupportedCampaigns[_user];
    }

    /**
     * @dev Get contributors for a campaign
     */
    function getCampaignContributors(uint256 _campaignId) 
        external 
        view 
        campaignExists(_campaignId) 
        returns (address[] memory) 
    {
        return campaignContributors[_campaignId];
    }

    /**
     * @dev Get user's contribution to a campaign
     */
    function getUserContribution(uint256 _campaignId, address _user) 
        external 
        view 
        campaignExists(_campaignId) 
        returns (uint256) 
    {
        return contributions[_campaignId][_user];
    }

    /**
     * @dev Get platform statistics
     */
    function getPlatformStats() external view returns (
        uint256 _totalCampaigns,
        uint256 _totalFundsRaised,
        uint256 _activeCampaigns,
        uint256 _successfulCampaigns,
        uint256 _verifiedCampaigns
    ) {
        uint256 active = 0;
        uint256 successful = 0;
        uint256 verified = 0;

        for (uint256 i = 0; i < totalCampaigns; i++) {
            if (campaigns[i].status == CampaignStatus.Active) active++;
            if (campaigns[i].status == CampaignStatus.Successful) successful++;
            if (campaigns[i].verified) verified++;
        }

        return (totalCampaigns, totalFundsRaised, active, successful, verified);
    }

    /**
     * @dev Get time remaining for a campaign
     */
    function getTimeRemaining(uint256 _campaignId) 
        external 
        view 
        campaignExists(_campaignId) 
        returns (uint256) 
    {
        Campaign memory campaign = campaigns[_campaignId];
        if (block.timestamp >= campaign.deadline) {
            return 0;
        }
        return campaign.deadline - block.timestamp;
    }

    receive() external payable {}
}
