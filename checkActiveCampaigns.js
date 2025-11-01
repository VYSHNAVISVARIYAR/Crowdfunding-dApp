const { ethers } = require('ethers');
require('dotenv').config();

async function checkActiveCampaigns() {
  try {
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    const contractAddress = '0xF75A4698262a03D4106A9AcE44d051a75FC458E5';

    const abi = [
      'function totalCampaigns() view returns (uint256)',
      'function campaigns(uint256) view returns (address creator, string title, string description, string category, uint256 fundingGoal, uint256 fundsRaised, uint256 deadline, uint8 status, uint256 contributorsCount, bool verified)',
      'function getCampaignDonators(uint256) view returns (address[], uint256[])'
    ];

    const contract = new ethers.Contract(contractAddress, abi, provider);
    const total = await contract.totalCampaigns();
    console.log(`\n📊 Total campaigns: ${total}`);

    const now = Math.floor(Date.now() / 1000);
    const validCampaigns = [];

    for (let i = 0; i < total; i++) {
      try {
        console.log(`\n🔍 Checking campaign ${i}...`);
        const campaign = await contract.campaigns(i);

        // Check if campaign has valid data
        if (!campaign.creator || campaign.creator === '0x0000000000000000000000000000000000000000') {
          console.log(`   ❌ Empty creator, skipping`);
          continue;
        }

        const deadline = Number(campaign.deadline.toString());
        const isActive = campaign.status === 0 && deadline > now;

        console.log(`   Creator: ${campaign.creator}`);
        console.log(`   Title: ${campaign.title}`);
        console.log(`   Status: ${campaign.status} (${isActive ? 'Active' : 'Ended'})`);
        console.log(`   Deadline: ${new Date(deadline * 1000).toISOString()}`);
        console.log(`   Goal: ${ethers.formatEther(campaign.fundingGoal)} ETH`);
        console.log(`   Raised: ${ethers.formatEther(campaign.fundsRaised)} ETH`);

        if (isActive) {
          validCampaigns.push({
            id: i,
            creator: campaign.creator,
            title: campaign.title,
            goal: campaign.fundingGoal,
            raised: campaign.fundsRaised
          });
        }

      } catch (error) {
        console.log(`   ❌ Error fetching campaign ${i}: ${error.message}`);
      }
    }

    console.log(`\n✅ Active campaigns: ${validCampaigns.length}`);
    validCampaigns.forEach(c => {
      console.log(`   ${c.id}: ${c.title} by ${c.creator.slice(0, 6)}...${c.creator.slice(-4)}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkActiveCampaigns();
