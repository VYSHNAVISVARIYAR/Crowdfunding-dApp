import { useState, useEffect } from 'react';
import { X, Award, DollarSign } from 'lucide-react';
import { useWeb3 } from '../context/Web3Context';
import toast from 'react-hot-toast';
import { ethers } from 'ethers';
import { calculateRewardTokens, handleTxError } from '../utils/helpers';

const DonationModal = ({ campaign, isOpen, onClose }) => {
  const { crowdfundingContract, account, rewardTokenContract } = useWeb3();
  const [contributionAmount, setContributionAmount] = useState('');
  const [contributing, setContributing] = useState(false);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [balanceLoading, setBalanceLoading] = useState(false);

  // Load token balance when modal opens
  useEffect(() => {
    const loadTokenBalance = async () => {
      if (!rewardTokenContract || !account) return;

      try {
        setBalanceLoading(true);
        const balance = await rewardTokenContract.balanceOf(account);
        setTokenBalance(ethers.formatEther(balance.toString()));
      } catch (error) {
        console.error('Error loading token balance:', error);
        setTokenBalance('0');
      } finally {
        setBalanceLoading(false);
      }
    };

    if (isOpen && account) {
      loadTokenBalance();
    }
  }, [isOpen, rewardTokenContract, account]);

  if (!isOpen || !campaign) return null;

  const handleContribute = async (e) => {
    e.preventDefault();

    if (!contributionAmount || isNaN(contributionAmount) || Number(contributionAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setContributing(true);
    const toastId = toast.loading('Preparing contribution...');

    try {
      // Convert amount to wei
      const amountWei = ethers.parseEther(contributionAmount);

      // Get gas estimate
      const gasEstimate = await crowdfundingContract.contribute.estimateGas(
        campaign.id,
        { value: amountWei }
      );

      // Add 20% buffer to gas estimate
      const gasLimit = (gasEstimate * 120n) / 100n;

      toast.loading('Please confirm the transaction in MetaMask...', { id: toastId });

      // Send the transaction
      const tx = await crowdfundingContract.contribute(campaign.id, {
        value: amountWei,
        gasLimit
      });

      toast.loading('Transaction submitted. Waiting for confirmation...', { id: toastId });

      // Wait for transaction to be mined
      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toast.success(`✅ Contribution successful! Transaction: ${tx.hash.slice(0, 10)}...${tx.hash.slice(-8)}`, {
          id: toastId,
          duration: 6000
        });
        console.log('Transaction successful:', {
          hash: tx.hash,
          gasUsed: receipt.gasUsed.toString(),
          blockNumber: receipt.blockNumber
        });
        setContributionAmount('');
        onClose(); // Close modal after successful donation
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('Contribution error:', error);
      toast.error(handleTxError(error), { id: toastId });
    } finally {
      setContributing(false);
    }
  };

  const isActive = campaign.status === 0 || campaign.status === 'active' || campaign.status === 'Active';
  const isCreator = account && campaign.creator && campaign.creator.toLowerCase() === account.toLowerCase();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Support Campaign</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Campaign Info */}
        <div className="p-6 border-b">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-bold text-lg">
                {campaign.title ? campaign.title.charAt(0).toUpperCase() : 'C'}
              </span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 line-clamp-1">{campaign.title}</h3>
              <p className="text-sm text-gray-500">{campaign.category}</p>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">
              {campaign.amountRaised || campaign.raised || campaign.fundsRaised || '0'} ETH raised
            </span>
            <span className="text-gray-600">
              of {campaign.goal || campaign.fundingGoal || '0'} ETH
            </span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(
                  (Number(campaign.amountRaised || campaign.raised || campaign.fundsRaised || 0) /
                   Number(campaign.goal || campaign.fundingGoal || 1)) * 100,
                  100
                )}%`
              }}
            />
          </div>
        </div>

        {/* Donation Form */}
        {isActive && account && !isCreator ? (
          <form onSubmit={handleContribute} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Contribution Amount (ETH)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                  placeholder="0.1"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            {contributionAmount && Number(contributionAmount) > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg space-y-2">
                <div className="flex items-center space-x-2 text-blue-700">
                  <Award size={18} />
                  <span className="text-sm font-semibold">
                    You'll receive {calculateRewardTokens(contributionAmount)} CFRT reward tokens
                  </span>
                </div>
                {account && (
                  <div className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                    Current balance: {balanceLoading ? '...' : `${tokenBalance} CFRT`}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={contributing || !contributionAmount}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {contributing ? 'Contributing...' : 'Contribute Now'}
            </button>
          </form>
        ) : (
          <div className="p-6">
            <div className="text-center">
              <div className="text-gray-400 mb-2">
                <DollarSign size={32} className="mx-auto" />
              </div>
              <p className="text-gray-600">
                {isCreator
                  ? "You can't donate to your own campaign"
                  : !account
                    ? "Connect your wallet to donate"
                    : !isActive
                      ? "This campaign has ended"
                      : "Donation not available"}
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="w-full bg-gray-200 text-gray-800 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DonationModal;
