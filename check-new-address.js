require('dotenv').config();
const { ethers } = require('ethers');

async function checkNewAddress() {
  if (!process.env.SEPOLIA_RPC_URL) {
    console.log('❌ SEPOLIA_RPC_URL not found in .env file');
    return;
  }

  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  const newAddress = '0x09594A6c8813ad96342E590b16884e8835373b86';

  console.log('🔍 Checking Sepolia balance for new address...');
  console.log('👤 Address:', newAddress);

  try {
    const balance = await provider.getBalance(newAddress);
    const balanceInEth = ethers.formatEther(balance);

    console.log('💰 Sepolia Balance:', balanceInEth, 'ETH');

    if (parseFloat(balanceInEth) > 0) {
      console.log('\n✅ New address has Sepolia test ETH!');
      console.log('🚀 Ready to deploy contracts with this address');

      // Check if we need to update the private key
      console.log('\n📝 To use this address for deployment, we need the private key');
      console.log('Please provide the private key for this address in your .env file');
      console.log('Or let me know if you want to use this address instead');

    } else {
      console.log('\n❌ New address also has no Sepolia test ETH');
      console.log('You need to get test ETH for this address too');
      console.log('\n🚰 Visit one of these faucets:');
      console.log('1. QuickNode: https://faucet.quicknode.com/ethereum/sepolia');
      console.log('2. Infura: https://www.infura.io/faucet/sepolia');
      console.log('3. Alchemy: https://sepoliafaucet.com/');
    }
  } catch (error) {
    console.log('❌ Error checking balance:', error.message);
  }
}

checkNewAddress();
