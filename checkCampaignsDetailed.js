const { ethers } = require('ethers');
require('dotenv').config();

async function checkAllCampaigns() {
  try {
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    const contractAddress = '0xF75A4698262a03D4106A9AcE44d051a75FC458E5';

    // Full ABI for the Crowdfunding contract
    const abi = [
      'function totalCampaigns() view returns (uint256)',
      'function campaigns(uint256) view returns (address creator, string title, string description, string category, uint256 fundingGoal, uint256 fundsRaised, uint256 deadline, uint8 status, uint256 contributorsCount, bool verified)',
      'function getCampaignDonators(uint256) view returns (address[], uint256[])'
    ];

    const contract = new ethers.Contract(contractAddress, abi, provider);
    const total = await contract.totalCampaigns();
    console.log(`📊 Total campaigns: ${total}`);

    for (let i = 0; i < total; i++) {
      try {
        console.log(`\n🔍 Checking campaign ${i}...`);
        const campaign = await contract.campaigns(i);

        console.log(`   Creator: ${campaign.creator}`);
        console.log(`   Title: ${campaign.title}`);
        console.log(`   Status: ${campaign.status}`);
        console.log(`   Goal: ${ethers.formatEther(campaign.fundingGoal)} ETH`);
        console.log(`   Raised: ${ethers.formatEther(campaign.fundsRaised)} ETH`);
        console.log(`   Contributors: ${campaign.contributorsCount}`);

        // Check if deadline is valid
        const deadline = Number(campaign.deadline.toString());
        const deadlineDate = new Date(deadline * 1000);
        console.log(`   Deadline: ${deadlineDate.toISOString()}`);

        // Check donators
        try {
          const [donators, amounts] = await contract.getCampaignDonators(i);
          console.log(`   Donators: ${donators.length}`);
        } catch (e) {
          console.log(`   ❌ Error getting donators: ${e.message}`);
        }

      } catch (error) {
        console.log(`   ❌ Error fetching campaign ${i}: ${error.message}`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkAllCampaigns();
