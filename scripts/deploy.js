const { ethers, run } = require("hardhat");
const fs = require("fs-extra");
const path = require("path");

async function main() {
  console.log("🚀 Starting deployment...");
  
  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("👤 Deployer:", deployer.address);
  console.log("💼 Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

  try {
    // Deploy Crowdfunding contract
    console.log("\n📦 Deploying Crowdfunding...");
    const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
    const crowdfunding = await Crowdfunding.deploy();
    await crowdfunding.waitForDeployment();
    
    const crowdfundingAddress = await crowdfunding.getAddress();
    console.log("✅ Crowdfunding deployed to:", crowdfundingAddress);

    // Get RewardToken address
    const rewardTokenAddress = await crowdfunding.rewardToken();
    console.log("🎫 RewardToken deployed to:", rewardTokenAddress);

    // Wait for confirmations with timeout
    console.log("\n⏳ Waiting for confirmations...");
    try {
      const receipt = await Promise.race([
        crowdfunding.deploymentTransaction().wait(1),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Confirmation timeout')), 10000))
      ]);
      console.log("✅ Transaction confirmed in block:", receipt.blockNumber);
    } catch (error) {
      console.warn("⚠️ Could not wait for confirmations:", error.message);
      console.log("ℹ️ Proceeding with deployment...");
    }

    // Prepare deployment info
    const network = await ethers.provider.getNetwork();
    const deploymentInfo = {
      network: network.name === 'unknown' ? 'localhost' : network.name,
      chainId: network.chainId.toString(),
      crowdfundingAddress,
      rewardTokenAddress,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      transactionHash: crowdfunding.deploymentTransaction().hash
    };

    // Save deployment info
    const deploymentsDir = path.join(__dirname, "..", "deployments");
    await fs.ensureDir(deploymentsDir);
    
    const deploymentPath = path.join(deploymentsDir, `${network.chainId}.json`);
    
    // Convert BigInt to string for JSON serialization
    const serializableDeploymentInfo = JSON.parse(JSON.stringify(deploymentInfo, (key, value) =>
      typeof value === 'bigint' ? value.toString() : value
    ));
    
    await fs.writeJson(deploymentPath, serializableDeploymentInfo, { spaces: 2 });
    console.log("\n📝 Deployment info saved to:", deploymentPath);
    
    // Update frontend config
    await updateFrontendConfig(network.chainId.toString(), {
      crowdfunding: crowdfundingAddress,
      rewardToken: rewardTokenAddress
    });
    
    console.log("\n🎉 Deployment successful!");
    console.log("📋 Contract addresses:");
    console.log(`- Crowdfunding: ${crowdfundingAddress}`);
    console.log(`- RewardToken:  ${rewardTokenAddress}`);
    
    // Try to verify on Etherscan if not local network
    if (network.chainId !== 31337 && network.chainId !== 1337) {
      console.log("\n🔍 Verifying on Etherscan...");
      await verifyContract(crowdfundingAddress, []);
    }
    
    return deploymentInfo;

  } catch (error) {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  }
}

async function updateFrontendConfig(chainId, addresses) {
  try {
    const clientDir = path.join(__dirname, "..", "client", "src", "contracts");
    await fs.ensureDir(clientDir);
    
    // Save contract addresses
    const configPath = path.join(clientDir, 'config.json');
    let config = {};
    
    if (await fs.pathExists(configPath)) {
      config = await fs.readJson(configPath);
    }
    
    config[chainId] = addresses;
    await fs.writeJson(configPath, config, { spaces: 2 });
    
    // Save ABIs
    const saveAbi = async (contractName) => {
      const artifact = await hre.artifacts.readArtifact(contractName);
      await fs.writeJson(
        path.join(clientDir, `${contractName}.json`),
        {
          abi: artifact.abi,
          address: addresses[contractName.toLowerCase()]
        },
        { spaces: 2 }
      );
    };
    
    await saveAbi('Crowdfunding');
    await saveAbi('RewardToken');
    
    console.log("\n🔄 Frontend config updated");
  } catch (error) {
    console.error("\n⚠️  Failed to update frontend config:", error);
  }
}

async function verifyContract(address, constructorArguments) {
  try {
    await run("verify:verify", {
      address,
      constructorArguments,
    });
    console.log("✅ Contract verified on Etherscan");
  } catch (error) {
    if (error.message.toLowerCase().includes("already verified")) {
      console.log("ℹ️  Contract already verified");
    } else {
      console.error("⚠️  Verification failed:", error.message);
    }
  }
}

// Run the deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Fatal error:", error);
    process.exit(1);
  });
