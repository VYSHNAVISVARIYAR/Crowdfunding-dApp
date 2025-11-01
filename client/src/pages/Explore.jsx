import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import CampaignCard from '../components/CampaignCard';
import { toast } from 'react-hot-toast';
import { fetchAllCampaigns } from '../utils/campaignUtils';

// Loading skeleton for campaign cards
const CampaignCardSkeleton = () => (
  <div className="bg-white rounded-xl shadow-md overflow-hidden h-full animate-pulse">
    <div className="p-5">
      <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
      <div className="h-4 bg-gray-200 rounded w-full mb-4"></div>
      <div className="h-4 bg-gray-200 rounded w-1/2 mb-6"></div>
      <div className="h-2 bg-gray-200 rounded w-full mb-2"></div>
      <div className="h-2 bg-gray-200 rounded w-5/6 mb-4"></div>
      <div className="flex justify-between">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-16"></div>
      </div>
    </div>
  </div>
);

const Explore = () => {
  const navigate = useNavigate();
  const { crowdfundingContract, account, connectWallet } = useWeb3();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState({ loaded: 0, total: 0, percent: 0 });

  // Clear cache when account changes to ensure fresh data
  useEffect(() => {
    if (window.clearCampaignCache) {
      console.log('🧹 Clearing campaign cache due to account change');
      window.clearCampaignCache();
    }

    // Force refresh when account changes or contract becomes available
    if (crowdfundingContract) {
      console.log('🔄 Account or contract changed, refreshing campaigns...');
      fetchCampaigns();
    } else {
      setLoading(false);
      setCampaigns([]);
    }
  }, [account, crowdfundingContract, fetchCampaigns]);

  // Fetch all campaigns with progress tracking
  const fetchCampaigns = useCallback(async () => {
    console.log('🔄 Starting campaign fetch...');
    console.log('Contract available:', !!crowdfundingContract);
    console.log('Account:', account);

    if (!crowdfundingContract) {
      console.error('❌ Crowdfunding contract not initialized');
      toast.error('Contract not connected. Please check your wallet connection.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadingProgress({ loaded: 0, total: 0, percent: 0 });

      // Test contract connection first
      try {
        console.log('🔗 Testing contract connection...');
        const totalCampaigns = await crowdfundingContract.totalCampaigns();
        console.log('✅ Contract connected successfully. Total campaigns:', totalCampaigns?.toString());
      } catch (contractError) {
        console.error('❌ Contract connection error:', contractError);
        toast.error('Failed to connect to contract. Please try reconnecting your wallet.');
        setLoading(false);
        return;
      }

      const campaigns = await fetchAllCampaigns(
        crowdfundingContract,
        account,
        {
          onProgress: (progress) => {
            setLoadingProgress(progress);
          }
        }
      );

      if (Array.isArray(campaigns)) {
        // Log detailed information for debugging
        console.log('=== CAMPAIGN DEBUG INFO ===');
        console.log('Total campaigns fetched:', campaigns.length);
        console.log('Current account:', account);
        console.log('Campaigns details:', campaigns.map(c => ({
          id: c.id,
          title: c.title,
          creator: c.creator,
          status: c.status,
          goal: c.goal,
          amountRaised: c.amountRaised,
          isOwnCampaign: c.creator && account ? c.creator.toLowerCase() === account.toLowerCase() : false
        })));

        // Filter out campaigns created by the current user
        const filteredCampaigns = account
          ? campaigns.filter(campaign =>
              campaign.creator &&
              campaign.creator.toLowerCase() !== account.toLowerCase()
            )
          : campaigns;

        console.log(`After filtering: ${filteredCampaigns.length} campaigns from other creators`);

        setCampaigns(filteredCampaigns);
      } else {
        console.error('❌ Invalid campaigns data:', campaigns);
        toast.error('Received invalid campaign data');
      }
    } catch (error) {
      console.error('❌ Error fetching campaigns:', error);
      toast.error(`Failed to load campaigns: ${error.message || 'Unknown error'}`);
      // Set empty campaigns to show the empty state
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [crowdfundingContract, account]);
  
  // Initial load and reload when contract or account changes
  useEffect(() => {
    const init = async () => {
      if (crowdfundingContract) {
        await fetchCampaigns();
      } else {
        setLoading(false);
        setCampaigns([]);
      }
    };

    init();
  }, [crowdfundingContract, account, fetchCampaigns]);

  // Show loading skeleton while loading
  if (loading && campaigns.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-extrabold text-gray-900 mb-4">Discover & Support</h1>
            <p className="text-xl text-gray-600">Loading campaigns...</p>
          </div>
          
          {/* Loading Progress */}
          {loadingProgress.total > 0 && (
            <div className="mb-8">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Loading campaigns...</span>
                <span>{loadingProgress.percent}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className="bg-blue-600 h-2.5 rounded-full" 
                  style={{ width: `${loadingProgress.percent}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-500 mt-2 text-right">
                Loaded {loadingProgress.loaded} of {loadingProgress.total} campaigns
              </p>
            </div>
          )}
          
          {/* Skeleton Loader */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <CampaignCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">Discover & Support</h1>
          <p className="text-xl text-gray-600">Find amazing projects by other creators and make a difference with your donation</p>
        </div>

        {/* Campaign Grid */}
        <div className="w-full">
          {campaigns.length > 0 ? (
            <>
              <div className="mb-4 text-sm text-gray-600 bg-yellow-50 p-3 rounded-lg">
                <strong>📊 Debug Info:</strong> Showing {campaigns.length} campaigns from other creators
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {campaigns.map((campaign) => (
                  <CampaignCard
                    key={campaign.id}
                    campaign={campaign}
                    onClick={() => navigate(`/campaign/${campaign.id}`)}
                  />
                ))}
              </div>
              
              {/* Show loading indicator for infinite scroll */}
              {loading && (
                <div className="col-span-full flex justify-center mt-8">
                  <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900">
                {loading ? 'Loading...' : 'No active campaigns found'}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {!account
                  ? 'Connect your wallet to see campaigns you can donate to.'
                  : campaigns.length === 0
                    ? 'No campaigns have been created yet. Be the first to create one!'
                    : 'No active campaigns from other creators are available right now.'}
              </p>
              
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={fetchCampaigns}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Refresh
                </button>

                {!account && (
                  <button
                    onClick={connectWallet}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                  >
                    Connect Wallet to Donate
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Explore;
