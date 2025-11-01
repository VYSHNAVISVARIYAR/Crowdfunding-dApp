const { ethers } = require("hardhat");

async function main() {
  const crowdfundingAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const rewardTokenAddress = "0xa16E02E87b7454126E5E10d957A927A7F5B5d2be";
  
  console.log("Checking contract deployment...");
  
  // Check Crowdfunding contract
  const crowdfundingCode = await ethers.provider.getCode(crowdfundingAddress);
  console.log("\nCrowdfunding Contract:");
  console.log("Address:", crowdfundingAddress);
  console.log("Code length:", crowdfundingCode.length);
  console.log("Has code:", crowdfundingCode !== "0x" ? "✅ Yes" : "❌ No");
  
  // Check RewardToken contract
  const rewardTokenCode = await ethers.provider.getCode(rewardTokenAddress);
  console.log("\nRewardToken Contract:");
  console.log("Address:", rewardTokenAddress);
  console.log("Code length:", rewardTokenCode.length);
  console.log("Has code:", rewardTokenCode !== "0x" ? "✅ Yes" : "❌ No");
  
  if (crowdfundingCode === "0x" || rewardTokenCode === "0x") {
    console.log("\n❌ One or more contracts are not deployed");
    process.exit(1);
  }
  
  console.log("\n✅ Both contracts are deployed successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
