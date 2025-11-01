const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Crowdfunding Platform", function () {
  let crowdfunding, rewardToken;
  let owner, creator, contributor1, contributor2;

  beforeEach(async function () {
    [owner, creator, contributor1, contributor2] = await ethers.getSigners();

    const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
    crowdfunding = await Crowdfunding.deploy();
    await crowdfunding.waitForDeployment();

    const rewardTokenAddress = await crowdfunding.rewardToken();
    rewardToken = await ethers.getContractAt("RewardToken", rewardTokenAddress);
  });

  describe("Campaign Creation", function () {
    it("Should create a campaign successfully", async function () {
      const tx = await crowdfunding.connect(creator).createCampaign(
        "Test Campaign",
        "This is a test campaign",
        "https://example.com/image.jpg",
        "Technology",
        ethers.parseEther("10"),
        30
      );

      await expect(tx).to.emit(crowdfunding, "CampaignCreated");

      const campaign = await crowdfunding.campaigns(0);
      expect(campaign.title).to.equal("Test Campaign");
      expect(campaign.fundingGoal).to.equal(ethers.parseEther("10"));
      expect(campaign.creator).to.equal(creator.address);
    });

    it("Should reject campaign with zero funding goal", async function () {
      await expect(
        crowdfunding.connect(creator).createCampaign(
          "Test Campaign",
          "Description",
          "",
          "Technology",
          0,
          30
        )
      ).to.be.revertedWith("Funding goal must be positive");
    });
  });

  describe("Contributions", function () {
    beforeEach(async function () {
      await crowdfunding.connect(creator).createCampaign(
        "Test Campaign",
        "Description",
        "",
        "Technology",
        ethers.parseEther("10"),
        30
      );
    });

    it("Should accept contributions", async function () {
      const contributionAmount = ethers.parseEther("1");
      
      await expect(
        crowdfunding.connect(contributor1).contribute(0, { value: contributionAmount })
      ).to.emit(crowdfunding, "ContributionReceived");

      const campaign = await crowdfunding.campaigns(0);
      expect(campaign.fundsRaised).to.equal(contributionAmount);
      expect(campaign.contributorsCount).to.equal(1);
    });

    it("Should issue reward tokens for contributions", async function () {
      const contributionAmount = ethers.parseEther("1");
      
      await crowdfunding.connect(contributor1).contribute(0, { value: contributionAmount });

      const balance = await rewardToken.balanceOf(contributor1.address);
      expect(balance).to.be.gt(0);
    });

    it("Should update status to Successful when goal is reached", async function () {
      await crowdfunding.connect(contributor1).contribute(0, { 
        value: ethers.parseEther("10") 
      });

      const campaign = await crowdfunding.campaigns(0);
      expect(campaign.status).to.equal(1); // Successful
    });
  });

  describe("Fund Withdrawal", function () {
    beforeEach(async function () {
      await crowdfunding.connect(creator).createCampaign(
        "Test Campaign",
        "Description",
        "",
        "Technology",
        ethers.parseEther("10"),
        30
      );
    });

    it("Should allow withdrawal when goal is met", async function () {
      await crowdfunding.connect(contributor1).contribute(0, { 
        value: ethers.parseEther("10") 
      });

      const balanceBefore = await ethers.provider.getBalance(creator.address);
      await crowdfunding.connect(creator).withdrawFunds(0);
      const balanceAfter = await ethers.provider.getBalance(creator.address);

      expect(balanceAfter).to.be.gt(balanceBefore);
    });

    it("Should deduct platform fee on withdrawal", async function () {
      await crowdfunding.connect(contributor1).contribute(0, { 
        value: ethers.parseEther("10") 
      });

      await crowdfunding.connect(creator).withdrawFunds(0);

      const accumulatedFees = await crowdfunding.accumulatedFees();
      expect(accumulatedFees).to.be.gt(0);
    });

    it("Should reject double withdrawal", async function () {
      await crowdfunding.connect(contributor1).contribute(0, { 
        value: ethers.parseEther("10") 
      });

      await crowdfunding.connect(creator).withdrawFunds(0);

      await expect(
        crowdfunding.connect(creator).withdrawFunds(0)
      ).to.be.revertedWith("Funds already withdrawn");
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to verify campaigns", async function () {
      await crowdfunding.connect(creator).createCampaign(
        "Test Campaign",
        "Description",
        "",
        "Technology",
        ethers.parseEther("10"),
        30
      );

      await expect(
        crowdfunding.connect(owner).verifyCampaign(0)
      ).to.emit(crowdfunding, "CampaignVerified");

      const campaign = await crowdfunding.campaigns(0);
      expect(campaign.verified).to.be.true;
    });

    it("Should allow owner to update platform fee", async function () {
      await crowdfunding.connect(owner).setPlatformFee(5);
      expect(await crowdfunding.platformFeePercentage()).to.equal(5);
    });

    it("Should reject fee above 10%", async function () {
      await expect(
        crowdfunding.connect(owner).setPlatformFee(11)
      ).to.be.revertedWith("Fee cannot exceed 10%");
    });

    it("Should allow owner to pause contract", async function () {
      await crowdfunding.connect(owner).pause();

      await expect(
        crowdfunding.connect(creator).createCampaign(
          "Test",
          "Desc",
          "",
          "Tech",
          ethers.parseEther("1"),
          30
        )
      ).to.be.reverted;
    });
  });

  describe("Platform Statistics", function () {
    it("Should return accurate platform stats", async function () {
      await crowdfunding.connect(creator).createCampaign(
        "Campaign 1",
        "Description",
        "",
        "Technology",
        ethers.parseEther("10"),
        30
      );

      await crowdfunding.connect(creator).createCampaign(
        "Campaign 2",
        "Description",
        "",
        "Art",
        ethers.parseEther("5"),
        30
      );

      const stats = await crowdfunding.getPlatformStats();
      expect(stats[0]).to.equal(2); // totalCampaigns
    });
  });
});
