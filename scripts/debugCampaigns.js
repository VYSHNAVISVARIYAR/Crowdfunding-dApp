const fs = require("fs");

async function main() {
  console.log("🔍 Checking campaign data in detail...");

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
  console.log(`📊 Total campaigns: ${totalCampaigns}`);

  if (Number(totalCampaigns.toString()) === 0) {
    console.log("❌ No campaigns found");
    return;
  }

  // Check each campaign with error handling
  for (let i = 0; i < Math.min(Number(totalCampaigns.toString()), 5); i++) {
    try {
      console.log(`\n🏷️  Checking Campaign ${i}...`);
      const campaign = await contract.campaigns(i);

      // Safe parsing with fallbacks
      const title = campaign.title || 'No title';
      const creator = campaign.creator || '0x0000000000000000000000000000000000000000';
      const deadline = campaign.deadline ? Number(campaign.deadline.toString()) : 0;
      const status = campaign.status ? Number(campaign.status.toString()) : 0;
      const amountRaised = campaign.amountRaised ? ethers.formatEther(campaign.amountRaised.toString()) : '0';
      const goal = campaign.fundingGoal ? ethers.formatEther(campaign.fundingGoal.toString()) : '0';

      console.log(`   Title: ${title}`);
      console.log(`   Creator: ${creator}`);
      console.log(`   Status: ${status} (0=Active, 1=Successful, 2=Failed, 3=Ended)`);
      console.log(`   Deadline: ${deadline} (${new Date(deadline * 1000).toLocaleString()})`);
      console.log(`   Funds: ${amountRaised} / ${goal} ETH`);
      console.log(`   Contributors: ${campaign.contributorsCount || 0}`);

      // Check if this should be active
      const now = Math.floor(Date.now() / 1000);
      const isDeadlineValid = deadline > now;
      console.log(`   Current time: ${now} (${new Date(now * 1000).toLocaleString()})`);
      console.log(`   Should be active: ${status === 0 && isDeadlineValid ? 'YES' : 'NO'}`);

    } catch (error) {
      console.error(`❌ Error fetching campaign ${i}:`, error.message);
      console.log(`   Raw campaign data:`, campaign);
    }
  }

  console.log("\n💡 Frontend should show donate button if:");
  console.log("   - Campaign status = 0 (Active)");
  console.log("   - Deadline is in the future");
  console.log("   - Wallet is connected");
  console.log("   - User is not the campaign creator");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
