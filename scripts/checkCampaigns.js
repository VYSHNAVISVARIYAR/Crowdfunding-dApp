const { ethers } = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔍 Checking existing campaigns on blockchain...");

  // Get deployed contract address
  const network = await hre.ethers.provider.getNetwork();
  const chainId = network.chainId.toString();
  const deploymentPath = `./deployments/${chainId}.json`;

  if (!fs.existsSync(deploymentPath)) {
    console.error(`❌ Contract not deployed to ${hre.network.name}. Run 'npm run deploy' first.`);
    return;
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const contract = await hre.ethers.getContractAt(
    "Crowdfunding",
    deployment.crowdfundingAddress
  );

  // Get total campaigns
  const totalCampaigns = await contract.totalCampaigns();
  console.log(`📊 Total campaigns found: ${totalCampaigns}`);

  if (Number(totalCampaigns.toString()) === 0) {
    console.log("❌ No campaigns found on blockchain");
    return;
  }

  // Check each campaign
  for (let i = 0; i < Math.min(Number(totalCampaigns.toString()), 10); i++) {
    try {
      const campaign = await contract.campaigns(i);
      const now = Math.floor(Date.now() / 1000);
      const deadline = Number(campaign.deadline.toString());

      console.log(`\n🏷️  Campaign ${i}:`);
      console.log(`   Title: ${campaign.title}`);
      console.log(`   Status (contract): ${campaign.status} (0=Active, 1=Successful, 2=Failed, 3=Ended)`);
      console.log(`   Deadline: ${deadline} (${new Date(deadline * 1000).toLocaleString()})`);
      console.log(`   Current time: ${now} (${new Date(now * 1000).toLocaleString()})`);
      console.log(`   Deadline passed: ${deadline < now ? 'YES' : 'NO'}`);
      console.log(`   Funds raised: ${ethers.formatEther(campaign.amountRaised)} ETH`);
      console.log(`   Goal: ${ethers.formatEther(campaign.fundingGoal)} ETH`);
      console.log(`   Creator: ${campaign.creator}`);
      console.log(`   Verified: ${campaign.verified}`);
    } catch (error) {
      console.error(`❌ Error fetching campaign ${i}:`, error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
