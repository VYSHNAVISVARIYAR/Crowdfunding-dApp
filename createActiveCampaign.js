const { ethers } = require('ethers');
require('dotenv').config();

async function createActiveTestCampaign() {
  try {
    // Use the correct contract address from deployment
    const contractAddress = '0xCfbB0e9931e2c2881b4CB66af991CB4e9a8Abd21';

    console.log('🔗 Connecting to Sepolia network...');
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/082bacfc0e294db5ac648f41af2bc92f');
    const privateKey = process.env.PRIVATE_KEY;

    if (!privateKey) {
      throw new Error('PRIVATE_KEY not found in .env file');
    }

    const wallet = new ethers.Wallet(privateKey, provider);

    // Test network connection
    const network = await provider.getNetwork();
    console.log('✅ Connected to:', network.name, 'Chain ID:', network.chainId);

    const contractABI = [
      'function createCampaign(string title, string description, string category, uint256 goal, uint256 deadline) returns (uint256)',
      'function totalCampaigns() view returns (uint256)'
    ];

    const contract = new ethers.Contract(contractAddress, contractABI, wallet);

    // Create campaign with future deadline (7 days from now for testing)
    const futureDeadline = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60);
    const goal = ethers.parseEther('0.1'); // 0.1 ETH goal for easier testing

    console.log('📝 Creating active test campaign...');
    console.log('   Contract:', contractAddress);
    console.log('   Deadline:', new Date(futureDeadline * 1000).toISOString());
    console.log('   Goal:', ethers.formatEther(goal), 'ETH');
    console.log('   From wallet:', wallet.address);

    const tx = await contract.createCampaign(
      'Test Campaign - Active',
      'This is a test campaign created for testing the dashboard functionality',
      'Technology',
      goal,
      futureDeadline
    );

    console.log('⏳ Transaction sent:', tx.hash);
    console.log('   Waiting for confirmation...');

    await tx.wait();

    // Check total campaigns
    const total = await contract.totalCampaigns();
    console.log('✅ Campaign created successfully!');
    console.log('📊 Total campaigns after creation:', total.toString());
    console.log('🎯 Next: Connect to web app and check dashboard/explore pages');

  } catch (error) {
    console.error('❌ Error creating campaign:', error.message);
    console.log('🔧 Troubleshooting:');
    console.log('   1. Check PRIVATE_KEY in .env file');
    console.log('   2. Ensure wallet has enough ETH for gas');
    console.log('   3. Verify you\'re on Sepolia testnet');
  }
}

createActiveTestCampaign();
