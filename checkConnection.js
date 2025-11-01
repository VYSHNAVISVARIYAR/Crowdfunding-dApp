const { ethers } = require('ethers');

async function checkConnection() {
  console.log('🔗 Checking blockchain connection...');

  try {
    // Check if we can connect to Sepolia
    const provider = new ethers.JsonRpcProvider('https://sepolia.infura.io/v3/082bacfc0e294db5ac648f41af2bc92f');
    const network = await provider.getNetwork();
    console.log('✅ Connected to network:', network.name, 'Chain ID:', network.chainId);

    // Check if contracts are deployed
    const config = require('./client/src/contracts/config.json');
    const chainConfig = config[network.chainId.toString()];

    if (chainConfig) {
      console.log('✅ Contract addresses found for network');
      console.log('   Crowdfunding:', chainConfig.crowdfunding);
      console.log('   RewardToken:', chainConfig.rewardToken);

      // Test contract connection
      const contract = new ethers.Contract(chainConfig.crowdfunding, [
        'function totalCampaigns() view returns (uint256)',
        'function owner() view returns (address)'
      ], provider);

      const totalCampaigns = await contract.totalCampaigns();
      const owner = await contract.owner();

      console.log('📊 Total campaigns:', totalCampaigns.toString());
      console.log('👑 Contract owner:', owner);

      if (totalCampaigns.toString() === '0') {
        console.log('❌ No campaigns found on blockchain');
        console.log('💡 Next steps:');
        console.log('   1. Connect to the web app and create a campaign');
        console.log('   2. Or run: npm run create-campaign (if available)');
      } else {
        console.log('✅ Campaigns exist on blockchain!');
        console.log('🔧 If web app still shows no campaigns, check:');
        console.log('   - Wallet connection in browser');
        console.log('   - Network selection in MetaMask (should be Sepolia)');
        console.log('   - Browser console for errors');
      }
    } else {
      console.log('❌ No contract addresses found for this network');
      console.log('💡 Make sure contracts are deployed to Sepolia testnet');
    }

  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.log('🔧 Troubleshooting:');
    console.log('   1. Check internet connection');
    console.log('   2. Verify Sepolia testnet is accessible');
    console.log('   3. Make sure MetaMask is on Sepolia network');
  }
}

checkConnection();
