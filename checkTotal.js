const { ethers } = require('ethers');
require('dotenv').config();

async function checkTotalCampaigns() {
  try {
    // Use the correct contract address from deployment
    const contractAddress = '0xCfbB0e9931e2c2881b4CB66af991CB4e9a8Abd21';

    console.log('🔗 Connecting to Sepolia network...');
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/082bacfc0e294db5ac648f41af2bc92f');

    // Test network connection
    const network = await provider.getNetwork();
    console.log('✅ Connected to:', network.name, 'Chain ID:', network.chainId);

    // Minimal ABI to just call totalCampaigns
    const abi = [
      'function totalCampaigns() view returns (uint256)'
    ];

    const contract = new ethers.Contract(contractAddress, abi, provider);
    const total = await contract.totalCampaigns();
    console.log('📊 Total campaigns on blockchain:', total.toString());

    if (total.toString() === '0') {
      console.log('❌ No campaigns found on blockchain');
      console.log('💡 Try creating a campaign first using the web interface');
    } else {
      console.log('✅ Campaigns exist! The issue might be with the web app connection');
    }

  } catch (error) {
    console.error('❌ Error checking total campaigns:', error.message);
    console.log('🔧 Troubleshooting tips:');
    console.log('   1. Check your internet connection');
    console.log('   2. Verify SEPOLIA_RPC_URL in .env file');
    console.log('   3. Make sure you\'re on Sepolia testnet in MetaMask');
  }
}

checkTotalCampaigns();
