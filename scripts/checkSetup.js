const fs = require("fs");

async function main() {
  console.log("🔧 Checking blockchain setup and connection...");

  try {
    // Check deployment
    const network = await hre.ethers.provider.getNetwork();
    const chainId = network.chainId.toString();
    const deploymentPath = `./deployments/${chainId}.json`;

    if (!fs.existsSync(deploymentPath)) {
      console.log("❌ No deployment found for current network");
      console.log("💡 Run: npm run deploy");
      return;
    }

    const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
    console.log("✅ Deployment found:");
    console.log(`   Network: ${deployment.network}`);
    console.log(`   Crowdfunding: ${deployment.crowdfundingAddress}`);
    console.log(`   RewardToken: ${deployment.rewardTokenAddress}`);

    // Check contract addresses
    const configPath = './client/src/contracts/config.json';
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const networkConfig = config[chainId];

      if (networkConfig) {
        console.log("✅ Config addresses match deployment");
      } else {
        console.log("❌ Config missing addresses for this network");
        console.log("💡 Update client/src/contracts/config.json with deployment addresses");
      }
    }

    // Check if we can connect to contracts
    const contract = await hre.ethers.getContractAt(
      "Crowdfunding",
      deployment.crowdfundingAddress
    );

    const totalCampaigns = await contract.totalCampaigns();
    console.log(`📊 Total campaigns: ${totalCampaigns}`);

    console.log("\n🎯 Frontend Setup Instructions:");
    console.log("1. Install MetaMask browser extension");
    console.log("2. Switch to Sepolia testnet in MetaMask");
    console.log("3. Get test ETH from a faucet (search 'sepolia faucet')");
    console.log("4. Visit http://localhost:3001");
    console.log("5. Click 'Connect Wallet' in the top right");
    console.log("6. Confirm the connection in MetaMask");
    console.log("7. Try creating a campaign or donating");

  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
