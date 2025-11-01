# Crowdfunding dApp - Blockchain Setup Guide

## 🔗 **Connecting to Blockchain & Seeing Transaction Confirmations**

Your dApp is properly configured for blockchain interactions! Here's how to ensure you see transaction confirmations:

### 📋 **Prerequisites**
1. **MetaMask Extension**: Install from [metamask.io](https://metamask.io)
2. **Sepolia Testnet**: Switch to Sepolia network in MetaMask
3. **Test ETH**: Get free Sepolia ETH from faucets

### 🚀 **Quick Setup Commands**
```bash
# Check current blockchain setup
npm run setup

# Deploy fresh contracts
npm run deploy

# Verify blockchain connection
npm run verify

# Get Sepolia ETH faucets
npm run faucet
```

### ⚙️ **Wallet Connection Steps**

1. **Open MetaMask** and click the network dropdown (top right)
2. **Select "Sepolia Test Network"**
3. **Get Test ETH** from:
   - [sepoliafaucet.com](https://sepoliafaucet.com)
   - [faucets.chain.link/sepolia](https://faucets.chain.link/sepolia)
4. **Visit** http://localhost:3001
5. **Click "Connect Wallet"** in the top right corner
6. **Confirm connection** in MetaMask popup

### ✅ **What You Should See**

#### **Successful Connection:**
- 🟢 Green "Connected" status in top right
- 📊 Dashboard shows campaign statistics
- 💰 "Donate" buttons appear on active campaigns
- 🔄 Real-time campaign updates

#### **Transaction Confirmations:**
- **Creating Campaigns:** "Campaign created successfully! Transaction: 0x1234...abcd"
- **Making Donations:** "Contribution successful! Transaction: 0x5678...efgh"
- **Toast Notifications:** Success messages with transaction hash links
- **Etherscan Links:** Click transaction hash to view on [sepolia.etherscan.io](https://sepolia.etherscan.io)

### 🔧 **Troubleshooting**

#### **"Transaction rejected" Messages:**
- ✅ Normal if you cancel in MetaMask
- 🔄 Try again and confirm the transaction

#### **"Insufficient funds" Messages:**
- ✅ Need test ETH for gas fees
- 💰 Get more from Sepolia faucets

#### **"Network error" Messages:**
- ✅ Check internet connection
- 🌐 Ensure MetaMask is on Sepolia network

#### **No "Donate" Buttons:**
- ✅ Only appear on active campaigns
- 👛 Must be connected to wallet
- 🚫 Don't appear if you're the campaign creator

### 🛠️ **Technical Details**

#### **Network Configuration:**
- **Chain ID:** 11155111 (Sepolia)
- **RPC URL:** https://sepolia.infura.io/v3/
- **Explorer:** https://sepolia.etherscan.io/

#### **Contract Addresses:**
```json
{
  "11155111": {
    "crowdfunding": "0x1dfF4B19a3cA5f630fDAE1a2b9f207c41726e87E",
    "rewardToken": "0x2636f6D5dF55fA8623B88A78eDd050Fbc0aA2806"
  }
}
```

#### **Transaction Features:**
- ⛽ **Gas Estimation:** Automatic with 20% buffer
- ⏱️ **Confirmation Wait:** Waits for blockchain confirmation
- 📝 **Event Logging:** Dispatches events for real-time updates
- 🔔 **Toast Notifications:** Success/error messages with transaction details

### 🎯 **Testing Transactions**

1. **Create a Campaign:**
   - Fill out the form
   - Click "Launch Campaign"
   - Confirm in MetaMask
   - See success message with transaction hash

2. **Make a Donation:**
   - Find an active campaign
   - Click blue "Donate" button
   - Enter amount and confirm
   - See confirmation message

3. **View on Etherscan:**
   - Click transaction hash in success message
   - View full transaction details on blockchain explorer

### 🔍 **Debugging**

If you still don't see confirmations:
1. **Check Browser Console** (F12 → Console tab)
2. **Verify MetaMask Network** (should show Sepolia)
3. **Check Wallet Balance** (need ETH for gas)
4. **Run Setup Check:** `npm run setup`

**Your dApp is fully configured for blockchain interactions! 🚀**
