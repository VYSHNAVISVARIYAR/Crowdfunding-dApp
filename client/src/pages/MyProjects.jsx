import { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import CampaignCard from '../components/CampaignCard';
import { toast } from 'react-hot-toast';
import { fetchAllCampaigns } from '../utils/campaignUtils';
import { RefreshCw } from 'lucide-react';
import { ethers } from 'ethers';

// Expose cache clearing function globally for debugging
if (typeof window !== 'undefined') {
  window.clearCampaignCache = () => {
    // Clear the campaign cache from campaignUtils
    if (window.campaignCache) {
      window.campaignCache.clear();
      console.log('🧹 Campaign cache cleared');
      toast.success('Campaign cache cleared. Refreshing...');
      window.location.reload();
    }
  };
}

const MyProjects = () => {
  const { crowdfundingContract, account, rewardTokenContract } = useWeb3();
  const [createdCampaigns, setCreatedCampaigns] = useState([]);
  const [donatedCampaigns, setDonatedCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('created');
  const [tokenBalance, setTokenBalance] = useState('0');
  const [balanceLoading, setBalanceLoading] = useState(false);

  const loadCampaigns = async () => {
    if (!crowdfundingContract || !account) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Fetch all campaigns using the campaignUtils
      const allCampaigns = await fetchAllCampaigns(crowdfundingContract, account);

      // Filter campaigns by creator and donations
      const userCreated = allCampaigns.filter(campaign =>
        campaign.creator && campaign.creator.toLowerCase() === account.toLowerCase()
      );

      const userDonated = allCampaigns.filter(campaign =>
        campaign.hasDonated === true ||
        (campaign.userContribution && Number(campaign.userContribution) > 0)
      );

      console.log('🔍 MyProjects: All campaigns:', allCampaigns.length);
      console.log('🔍 MyProjects: Created campaigns:', userCreated.length);
      console.log('🔍 MyProjects: Donated campaigns:', userDonated.length);
      console.log('🔍 MyProjects: Sample campaign hasDonated:', allCampaigns[0]?.hasDonated);
      console.log('🔍 MyProjects: Sample campaign userContribution:', allCampaigns[0]?.userContribution);

      setCreatedCampaigns(userCreated);
      setDonatedCampaigns(userDonated);
    } catch (error) {
      console.error('Error loading campaigns:', error);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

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

  useEffect(() => {
    loadCampaigns();
    loadTokenBalance();
  }, [crowdfundingContract, account, rewardTokenContract]);

  // Update global references for debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.crowdfundingContract = crowdfundingContract;
      window.account = account;
    }
  }, [crowdfundingContract, account]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-md p-6 animate-pulse">
              <div className="h-48 bg-gray-200 rounded mb-4"></div>
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
              <div className="h-2 bg-gray-200 rounded w-5/6 mb-2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Explore Projects</h1>
        <div className="flex items-center space-x-4">
          <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white px-4 py-2 rounded-lg">
            <div className="flex items-center space-x-2">
              <span className="text-sm opacity-90">CFRT Balance</span>
              <span className="text-lg font-bold">
                {balanceLoading ? '...' : `${tokenBalance} CFRT`}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              loadCampaigns();
              loadTokenBalance();
            }}
            disabled={loading || balanceLoading}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="border-b border-gray-200 mb-8">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('created')}
            className={`${
              activeTab === 'created'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            My Campaigns ({createdCampaigns.length})
          </button>
          <button
            onClick={() => setActiveTab('donated')}
            className={`${
              activeTab === 'donated'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Donated Campaigns ({donatedCampaigns.length})
          </button>
        </nav>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeTab === 'created' ? (
          createdCampaigns.length > 0 ? (
            createdCampaigns.map(campaign => (
              <CampaignCard 
                key={campaign.id} 
                campaign={campaign} 
              />
            ))
          ) : (
            <div className="col-span-3 text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900">No campaigns created yet</h3>
              <p className="mt-1 text-gray-500">Get started by creating your first campaign.</p>
              <div className="mt-6">
                <a
                  href="/create"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Create Campaign
                </a>
              </div>
            </div>
          )
        ) : donatedCampaigns.length > 0 ? (
          donatedCampaigns.map(campaign => (
            <CampaignCard 
              key={campaign.id} 
              campaign={campaign} 
            />
          ))
        ) : (
          <div className="col-span-3 text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900">No donated campaigns yet</h3>
            <p className="mt-1 text-gray-500">Make a donation to a campaign to see it here.</p>
            <div className="mt-6">
              <a
                href="/campaigns"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Browse Campaigns
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyProjects;
