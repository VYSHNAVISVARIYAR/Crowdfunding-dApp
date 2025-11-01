const fs = require("fs");
const { execSync } = require('child_process');

async function main() {
  console.log("🧹 Clearing all campaigns by redeploying fresh contracts...");

  // Get deployed contract address
  const network = await hre.ethers.provider.getNetwork();
  const chainId = network.chainId.toString();
  const deploymentPath = `./deployments/${chainId}.json`;

  if (!fs.existsSync(deploymentPath)) {
    console.log("ℹ️  No existing deployment found. Deploying fresh contracts...");
  } else {
    console.log("📄 Found existing deployment. Removing...");
    fs.unlinkSync(deploymentPath);
    console.log("✅ Existing deployment removed.");
  }

  // Run fresh deployment
  console.log("📦 Running fresh deployment...");
  execSync('npm run deploy', {
    stdio: 'inherit',
    cwd: process.cwd()
  });

  console.log("\n🎉 Fresh deployment complete!");
  console.log("✨ All campaigns have been completely removed!");
  console.log("🔄 You can now visit http://localhost:3001 to see a clean dashboard.");
  console.log("💡 Create real campaigns using the 'Create Campaign' button.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
