import { useState, useEffect } from 'react';
import { useWeb3 } from '../../context/Web3Context';
import { formatEther, parseEther } from '../../utils/helpers';
import { DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import toast from 'react-hot-toast';

const FeeManagement = () => {
  const { crowdfundingContract, isOwner } = useWeb3();
  const [currentFee, setCurrentFee] = useState('0');
  const [newFee, setNewFee] = useState('');
  const [withdrawableAmount, setWithdrawableAmount] = useState('0');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (crowdfundingContract && isOwner) {
      loadFeeData();
    }
  }, [crowdfundingContract, isOwner]);

  const loadFeeData = async () => {
    try {
      setLoading(true);

      const [fee, feesCollected] = await Promise.all([
        crowdfundingContract.platformFeePercentage(),
        crowdfundingContract.accumulatedFees()
      ]);

      setCurrentFee(Number(fee).toString());
      setWithdrawableAmount(feesCollected.toString());
    } catch (error) {
      console.error('Error loading fee data:', error);
      toast.error('Failed to load fee data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateFee = async (e) => {
    e.preventDefault();
    if (!newFee || isNaN(newFee) || parseFloat(newFee) < 0 || parseFloat(newFee) > 10) {
      toast.error('Please enter a valid fee between 0 and 10%');
      return;
    }

    try {
      setUpdating(true);
      const tx = await crowdfundingContract.setPlatformFee(
        Math.floor(parseFloat(newFee) * 100) // Convert percentage to basis points (e.g., 2% = 200)
      );
      await tx.wait();
      toast.success('Platform fee updated successfully');
      setCurrentFee(newFee);
      setNewFee('');
    } catch (error) {
      console.error('Error updating fee:', error);
      toast.error('Failed to update platform fee');
    } finally {
      setUpdating(false);
    }
  };

  const handleWithdrawFees = async () => {
    if (parseFloat(withdrawableAmount) <= 0) {
      toast.error('No fees available to withdraw');
      return;
    }

    try {
      setUpdating(true);
      const tx = await crowdfundingContract.withdrawPlatformFees();
      await tx.wait();
      toast.success('Fees withdrawn successfully');
      setWithdrawableAmount('0');
    } catch (error) {
      console.error('Error withdrawing fees:', error);
      toast.error('Failed to withdraw fees');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium text-gray-900 mb-6">Current Fee Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-gray-500 mb-1">Platform Fee</h4>
            <p className="text-2xl font-bold text-gray-900">{currentFee}%</p>
            <p className="text-xs text-gray-500 mt-1">Applied to each contribution</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-gray-500 mb-1">Available for Withdrawal</h4>
            <p className="text-2xl font-bold text-gray-900">
              {formatEther(withdrawableAmount)} ETH
            </p>
            <p className="text-xs text-gray-500 mt-1">Accumulated platform fees</p>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={handleWithdrawFees}
              disabled={parseFloat(withdrawableAmount) <= 0 || updating}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <ArrowUpRight className="w-4 h-4 mr-2" />
              {updating ? 'Processing...' : 'Withdraw Fees'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-medium text-gray-900 mb-6">Update Platform Fee</h3>
        <form onSubmit={handleUpdateFee} className="max-w-md">
          <div className="mb-4">
            <label htmlFor="newFee" className="block text-sm font-medium text-gray-700 mb-1">
              New Platform Fee (%)
            </label>
            <div className="mt-1 relative rounded-md shadow-sm">
              <input
                type="number"
                name="newFee"
                id="newFee"
                min="0"
                max="10"
                step="0.1"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="focus:ring-blue-500 focus:border-blue-500 block w-full pr-12 sm:text-sm border-gray-300 rounded-md p-2 border"
                placeholder={currentFee}
                aria-describedby="fee-helper"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm" id="fee-helper">
                  %
                </span>
              </div>
            </div>
            <p className="mt-2 text-sm text-gray-500" id="fee-description">
              Enter a value between 0% and 10%
            </p>
          </div>
          <button
            type="submit"
            disabled={!newFee || updating}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            <ArrowUpRight className="w-4 h-4 mr-2" />
            {updating ? 'Updating...' : 'Update Fee'}
          </button>
        </form>
      </div>
      
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-yellow-700">
              <span className="font-medium">Note:</span> Platform fees are taken from each contribution and accumulated for withdrawal.
              The current fee is applied to all new campaigns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeeManagement;
