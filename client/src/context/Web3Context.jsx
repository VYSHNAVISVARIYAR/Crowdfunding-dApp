import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import toast from 'react-hot-toast';
import CrowdfundingArtifact from '../contracts/Crowdfunding.json';
import RewardTokenArtifact from '../contracts/RewardToken.json';
import configData from '../contracts/config.json';

// Contract addresses for different networks
const CONTRACT_ADDRESSES = configData;

const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within Web3Provider');
  }
  return context;
};

export const Web3Provider = ({ children }) => {
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contracts, setContracts] = useState({
    crowdfunding: null,
    rewardToken: null,
  });
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chainId, setChainId] = useState(null);
  const [error, setError] = useState(null);

  // Initialize contracts
  const initializeContracts = useCallback(async () => {
    setError(null);
    setLoading(true);
    
    try {
      // Check if MetaMask is installed
      if (!window.ethereum) {
        throw new Error('Please install MetaMask!');
      }

      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      if (!accounts?.length) {
        throw new Error('No accounts found');
      }

      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      const web3Signer = await web3Provider.getSigner();
      const userAddress = await web3Signer.getAddress();
      const network = await web3Provider.getNetwork();
      const networkId = network.chainId.toString();

      // Get contract addresses for current network
      const networkAddresses = CONTRACT_ADDRESSES[network.chainId];

      if (!networkAddresses) {
        const supportedNetworks = Object.keys(CONTRACT_ADDRESSES).join(', ');
        const targetChainId = '0x' + parseInt('11155111').toString(16); // Sepolia chain ID in hex

        console.log('Current network not supported. Please switch to Sepolia testnet.');
        throw new Error(`Please switch to Sepolia testnet in your wallet. Supported networks: ${supportedNetworks}`);
      }

      console.log('Initializing contracts for network:', {
        chainId: network.chainId,
        name: network.name,
        userAddress,
        crowdfunding: networkAddresses.crowdfunding,
        rewardToken: networkAddresses.rewardToken
      });

      // Initialize contract instances
      const initContract = async (address, artifact) => {
        try {
          const contract = new ethers.Contract(
            address,
            artifact.abi,
            web3Signer
          );

          // Test the contract by calling a simple method
          try {
            if (artifact === CrowdfundingArtifact) {
              await contract.totalCampaigns().catch(e => console.warn('Could not call totalCampaigns:', e));
            } else if (artifact === RewardTokenArtifact) {
              await contract.name().catch(e => console.warn('Could not call token name:', e));
            }
          } catch (testError) {
            console.warn('Contract test call failed (might be expected):', testError);
          }

          console.log(`✅ Contract initialized at ${address}`);
          return contract;
        } catch (error) {
          console.error(`Error initializing contract at ${address}:`, error);
          throw new Error(`Failed to initialize contract: ${error.message}`);
        }
      };

      // Initialize both contracts in parallel
      const [crowdfunding, rewardToken] = await Promise.all([
        initContract(networkAddresses.crowdfunding, CrowdfundingArtifact),
        initContract(networkAddresses.rewardToken, RewardTokenArtifact)
      ]);

      // Update state
      setProvider(web3Provider);
      setSigner(web3Signer);
      setAccount(userAddress);
      setChainId(Number(network.chainId));
      setContracts({
        crowdfunding,
        rewardToken
      });

      // Check if user is the owner
      try {
        const owner = await crowdfunding.owner();
        setIsOwner(owner.toLowerCase() === userAddress.toLowerCase());
      } catch (e) {
        console.warn('Could not check owner status:', e);
        setIsOwner(false);
      }

      toast.success('Connected to wallet!');

      // Navigate to dashboard after successful connection
      setTimeout(() => {
        navigate('/campaigns');
      }, 1500); // Small delay to let the user see the success message

      return { crowdfunding, rewardToken };

    } catch (err) {
      console.error('Error initializing Web3:', err);
      setError(err.message);
      toast.error(err.message);
      return { crowdfunding: null, rewardToken: null };
    } finally {
      setLoading(false);
    }
  }, []);

  // Connect wallet - entry point for UI
  const connectWallet = async () => {
    try {
      await initializeContracts();

      // Navigate to dashboard after successful connection
      setTimeout(() => {
        navigate('/campaigns');
      }, 1500);
    } catch (error) {
      console.error('Error connecting wallet:', error);
      toast.error(error.message || 'Failed to connect wallet');
    }
  };

  // Disconnect wallet
  const disconnectWallet = async () => {
    console.log('Disconnecting wallet...');

    // Clear all local state immediately
    setProvider(null);
    setSigner(null);
    setAccount(null);
    setChainId(null);
    setContracts({
      crowdfunding: null,
      rewardToken: null
    });
    setIsOwner(false);
    setError(null);
    setLoading(false);

    // Force UI update by triggering a re-render
    console.log('Wallet state cleared, forcing UI update...');

    // Use a microtask to ensure state updates are processed
    Promise.resolve().then(() => {
      if (!account) {
        console.log('Account state verified as null');
      }
    });

    console.log('Wallet disconnected successfully');
  };

  // Handle account and chain changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      console.log('Accounts changed:', accounts);
      if (accounts.length === 0) {
        // MetaMask is locked or user has not connected any accounts
        console.log('No accounts connected, disconnecting...');
        disconnectWallet();
      } else if (account !== accounts[0]) {
        // Account changed
        console.log('Account changed to:', accounts[0]);
        setAccount(accounts[0]);
        initializeContracts();

        // Navigate to dashboard after account change
        setTimeout(() => {
          navigate('/campaigns');
        }, 1500);
      }
    };

    const handleChainChanged = () => {
      console.log('Chain changed, reloading page...');
      // Reload the page when chain changes
      window.location.reload();
    };

    // Set up event listeners
    console.log('Setting up MetaMask event listeners...');
    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    // Initialize on mount
    const init = async () => {
      if (window.ethereum) {
        try {
          // Check if MetaMask has any connected accounts
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          console.log('MetaMask accounts on init:', accounts);

          if (accounts.length > 0 && window.ethereum.selectedAddress) {
            console.log('MetaMask already connected, initializing...');
            await initializeContracts();

            // If on landing page, redirect to dashboard
            if (window.location.pathname === '/') {
              setTimeout(() => {
                navigate('/campaigns');
              }, 500);
            }
          } else if (account) {
            // If we have account state but no selectedAddress, clear state
            console.log('Account state exists but MetaMask not connected, clearing state...');
            disconnectWallet();
          }
        } catch (error) {
          console.error('Error during initialization:', error);
          if (account) {
            console.log('Error accessing MetaMask, clearing local state...');
            disconnectWallet();
          }
        }
      } else if (account) {
        // No MetaMask available but we have account state, clear it
        console.log('No MetaMask available, clearing account state...');
        disconnectWallet();
      }
    };
    init();

    // Set up periodic check for wallet connection
    const checkInterval = setInterval(async () => {
      if (account && window.ethereum) {
        try {
          const currentAccounts = await window.ethereum.request({ method: 'eth_accounts' });
          console.log('Periodic check - MetaMask accounts:', currentAccounts);

          if (currentAccounts.length === 0) {
            console.log('MetaMask has no accounts but we have local account state, disconnecting...');
            disconnectWallet();
          } else if (currentAccounts.length > 0 && currentAccounts[0] !== account) {
            console.log('MetaMask account changed, updating...');
            setAccount(currentAccounts[0]);
            initializeContracts();
          }
        } catch (error) {
          console.error('Error during periodic wallet check:', error);
          // If we can't access MetaMask accounts, assume disconnected
          if (account) {
            console.log('Cannot access MetaMask accounts, disconnecting...');
            disconnectWallet();
          }
        }
      }
    }, 3000); // Check every 3 seconds (less frequent to avoid interference)

    // Clean up
    return () => {
      console.log('Cleaning up MetaMask event listeners...');
      if (window.ethereum && window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
      clearInterval(checkInterval);
    };
  }, []); // Remove dependencies to prevent re-setup

  return (
    <Web3Context.Provider
      value={{
        account,
        provider,
        signer,
        crowdfundingContract: contracts.crowdfunding,
        rewardTokenContract: contracts.rewardToken,
        isOwner,
        loading,
        chainId,
        connectWallet,
        disconnectWallet,
        initializeContracts,
        isConnected: !!account && !!provider
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};
