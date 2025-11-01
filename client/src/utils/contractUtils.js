import { ethers } from 'ethers';

/**
 * Safely calls a contract method with multiple fallbacks
 * @param {Object} contract - The ethers contract instance
 * @param {string} methodName - The name of the method to call
 * @param {Array} args - Arguments to pass to the method
 * @param {*} defaultValue - Default value to return if all methods fail
 * @returns {Promise<*>} - The result of the method call or defaultValue
 */
export const safeContractCall = async (contract, methodName, args = [], defaultValue = null) => {
  if (!contract || !methodName) return defaultValue;

  const methodVariants = [
    // Try as a function call
    async () => await contract[methodName]?.(...args),
    // Try as a property getter
    async () => await contract[methodName],
    // Try with different capitalizations
    async () => await contract[`${methodName}()`]?.(...args),
    async () => await contract[`get${methodName.charAt(0).toUpperCase() + methodName.slice(1)}`]?.(...args),
    // Try all lowercase
    async () => await contract[methodName.toLowerCase()]?.(...args),
    // Try with 'get' prefix
    async () => await contract[`get_${methodName}`]?.(...args),
    async () => await contract[`get${methodName}`]?.(...args)
  ];

  for (const method of methodVariants) {
    try {
      const result = await method();
      if (result !== undefined && result !== null) {
        return result;
      }
    } catch (e) {
      // Silently try next method
    }
  }

  return defaultValue;
};

/**
 * Gets the total number of campaigns from a crowdfunding contract
 * @param {Object} crowdfundingContract - The crowdfunding contract instance
 * @returns {Promise<number>} - The total number of campaigns
 */
export const getTotalCampaigns = async (crowdfundingContract) => {
  if (!crowdfundingContract) {
    console.log('No crowdfunding contract provided');
    return 0;
  }
  
  try {
    console.log('Attempting to get total campaigns...');
    
    // First try to use getAllCampaigns if available
    if (crowdfundingContract.getAllCampaigns) {
      console.log('Using getAllCampaigns to get campaign count');
      const campaigns = await crowdfundingContract.getAllCampaigns();
      return campaigns.length;
    }
    
    // Fallback to trying to get totalCampaigns
    try {
      const totalCampaigns = await crowdfundingContract.totalCampaigns?.();
      if (totalCampaigns !== undefined && totalCampaigns !== null) {
        const count = parseInt(totalCampaigns.toString(), 10);
        console.log('Got total campaigns:', count);
        return count;
      }
    } catch (e) {
      console.log('Error getting total campaigns:', e.message);
    }
    
    // If we get here, we couldn't get the count
    console.log('Could not determine total campaigns, returning 0');
    return 0;
    
  } catch (error) {
    console.error('Error in getTotalCampaigns:', error);
    return 0;
  }
};

/**
 * Gets the token balance of an account
 * @param {Object} tokenContract - The token contract instance
 * @param {string} address - The account address
 * @returns {Promise<string>} - The token balance as a string
 */
export const getTokenBalance = async (tokenContract, address) => {
  if (!tokenContract) {
    console.error('No token contract provided');
    return '0';
  }
  
  if (!address) {
    console.error('No address provided for token balance check');
    return '0';
  }
  
  try {
    console.log('Getting token balance for address:', address);
    
    // Check if the contract has the balanceOf method
    if (!tokenContract.balanceOf) {
      console.error('Token contract does not have balanceOf method');
      console.log('Available methods:', Object.keys(tokenContract.functions || {}));
      return '0';
    }
    
    // Try to get the balance
    const balance = await tokenContract.balanceOf(address);
    
    if (balance === undefined || balance === null) {
      console.error('Received undefined or null balance');
      return '0';
    }
    
    const formattedBalance = ethers.utils.formatEther(balance.toString());
    console.log('Token balance:', formattedBalance);
    return formattedBalance;
    
  } catch (error) {
    console.error('Error in getTokenBalance:', {
      error: error.message,
      code: error.code,
      method: 'balanceOf',
      address: address,
      contractAddress: tokenContract?.address
    });
    
    // Return a default value or rethrow the error if needed
    return '0';
  }
};

/**
 * Initializes contract with proper error handling
 * @param {Object} provider - The ethers provider
 * @param {string} address - The contract address
 * @param {Array} abi - The contract ABI
 * @param {Object} signer - Optional signer for write operations
 * @returns {Object|null} - The contract instance or null if failed
 */
export const initContract = (provider, address, abi, signer = null) => {
  try {
    if (!address || !abi || !provider) return null;
    const contract = new ethers.Contract(
      address,
      abi,
      signer || provider
    );
    return contract;
  } catch (error) {
    console.error('Error initializing contract:', error);
    return null;
  }
};
