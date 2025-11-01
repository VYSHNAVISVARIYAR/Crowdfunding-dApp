const fs = require("fs");

async function main() {
  console.log("🔍 Verifying campaign removal...");

  // Check if deployment was updated
  const network = await hre.ethers.provider.getNetwork();
  const chainId = network.chainId.toString();
  const deploymentPath = `./deployments/${chainId}.json`;

  if (!fs.existsSync(deploymentPath)) {
    console.error(`❌ Deployment file not found: ${deploymentPath}`);
    return;
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  console.log("📄 Current deployment:");
  console.log(`   Contract: ${deployment.crowdfundingAddress}`);
  console.log(`   Network: ${deployment.network}`);
  console.log(`   Timestamp: ${deployment.timestamp}`);

  try {
    const contract = await hre.ethers.getContractAt(
      "Crowdfunding",
      deployment.crowdfundingAddress
    );

    const totalCampaigns = await contract.totalCampaigns();
    console.log(`📊 Total campaigns: ${totalCampaigns}`);

    if (Number(totalCampaigns.toString()) === 0) {
      console.log("✅ SUCCESS: All campaigns have been cleared!");
      console.log("🎯 The dashboard should now show 'No campaigns found'");
      console.log("💡 Users can create real campaigns using the 'Create Campaign' button");
    } else {
      console.log("⚠️  WARNING: Some campaigns still exist");
      console.log("🔄 You may need to run the clear script again");
    }

  } catch (error) {
    console.error("❌ Error checking contract:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
