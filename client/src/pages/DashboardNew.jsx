import { useState, useEffect, useCallback } from 'react';
import { Award, TrendingUp, Heart, Plus, Search, Filter, ArrowUpDown, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';
import { fetchAllCampaigns } from '../utils/campaignUtils';
import CampaignCard from '../components/CampaignCard';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { formatEther } from '../utils/helpers';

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

const Dashboard = () => {
  const { crowdfundingContract, rewardTokenContract, account, connectWallet } = useWeb3();
  const [createdCampaigns, setCreatedCampaigns] = useState([]);
  const [supportedCampaigns, setSupportedCampaigns] = useState([]);
  const [rewardBalance, setRewardBalance] = useState('0');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [tokenBalance, setTokenBalance] = useState('0');
  const [allCampaigns, setAllCampaigns] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Fetch all campaigns using the campaignUtils
  const fetchCampaigns = useCallback(async () => {
    console.log('🔄 DASHBOARD: Starting campaign fetch...');
    console.log('🔄 DASHBOARD: Contract available:', !!crowdfundingContract);
    console.log('🔄 DASHBOARD: Account:', account);

    if (!crowdfundingContract) {
      console.log('❌ DASHBOARD: No contract available');
      setLoading(false);
      return;
    }

    if (!account) {
      console.log('❌ DASHBOARD: No account available');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('🔄 DASHBOARD: Fetching all campaigns...');

      // Test contract connection first
      try {
        const totalCampaigns = await crowdfundingContract.totalCampaigns();
        console.log('✅ DASHBOARD: Contract connected. Total campaigns on blockchain:', totalCampaigns?.toString());
      } catch (contractError) {
        console.error('❌ DASHBOARD: Contract connection failed:', contractError);
        toast.error('Failed to connect to contract');
        setLoading(false);
        return;
      }

      // Fetch all campaigns using the campaignUtils (same as MyProjects)
      console.log('🔄 DASHBOARD: Calling fetchAllCampaigns...');
      const allCampaigns = await fetchAllCampaigns(crowdfundingContract, account);

      console.log('🔄 DASHBOARD: fetchAllCampaigns returned:', allCampaigns);
      console.log('🔄 DASHBOARD: Type of allCampaigns:', typeof allCampaigns);
      console.log('🔄 DASHBOARD: Is array?', Array.isArray(allCampaigns));

      if (Array.isArray(allCampaigns)) {
        console.log(`✅ DASHBOARD: Successfully fetched ${allCampaigns.length} campaigns`);

        // Log all campaigns with their creators
        console.log('🔄 DASHBOARD: All campaigns:');
        allCampaigns.forEach((campaign, index) => {
          console.log(`  ${index}: ${campaign.title} by ${campaign.creator} (status: ${campaign.status})`);
        });

        // Filter campaigns by creator and donations (same logic as MyProjects)
        const userCreated = allCampaigns.filter(campaign =>
          campaign.creator && campaign.creator.toLowerCase() === account.toLowerCase()
        );

        const userSupported = allCampaigns.filter(campaign =>
          campaign.hasDonated === true ||
          (campaign.userContribution && Number(campaign.userContribution) > 0) ||
          (campaign.contributors && Array.isArray(campaign.contributors) && account &&
           campaign.contributors.some(addr => addr.toLowerCase() === account.toLowerCase()))
        );

        console.log(`📊 DASHBOARD: Filtered results:`);
        console.log(`  - User created: ${userCreated.length} campaigns`);
        console.log(`  - User supported: ${userSupported.length} campaigns`);
        console.log(`  - Current account: ${account}`);
        console.log(`  - Sample campaign hasDonated:`, allCampaigns[0]?.hasDonated);
        console.log(`  - Sample campaign userContribution:`, allCampaigns[0]?.userContribution);
        console.log(`  - Sample campaign contributors:`, allCampaigns[0]?.contributors?.slice(0, 3));

        setCreatedCampaigns(userCreated);
        setSupportedCampaigns(userSupported);
        setAllCampaigns(allCampaigns);

        if (userCreated.length === 0) {
          console.warn('⚠️ DASHBOARD: No campaigns found for current user. This might be expected if user has no campaigns.');
        }
      } else {
        console.error('❌ DASHBOARD: fetchAllCampaigns did not return an array:', allCampaigns);
        toast.error('Failed to load campaigns - invalid data format');
      }
    } catch (error) {
      console.error('❌ DASHBOARD: Error in fetchCampaigns:', error);
      toast.error(`Failed to load campaigns: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [crowdfundingContract, account]);

  // Load token balance
  const loadTokenBalance = useCallback(async () => {
    if (!rewardTokenContract || !account) return;
    
    try {
      const balance = await rewardTokenContract.balanceOf(account);
      setTokenBalance(formatEther(balance.toString()));
    } catch (error) {
      console.error('Error loading token balance:', error);
      setTokenBalance('0');
    }
  }, [rewardTokenContract, account]);

  // Handle campaign updates and initial load
  useEffect(() => {
    const handleCampaignsUpdated = () => {
      console.log('Campaigns updated event received, refreshing...');
      fetchCampaigns();
    };

    // Add event listener for campaign updates
    window.addEventListener('campaigns-updated', handleCampaignsUpdated);

    // Initial data load
    const loadData = async () => {
      await Promise.all([
        fetchCampaigns(),
        loadTokenBalance()
      ]);
    };

    if (crowdfundingContract && account) {
      loadData();
    } else {
      setLoading(false);
    }

    // Cleanup event listener on unmount
    return () => {
      window.removeEventListener('campaigns-updated', handleCampaignsUpdated);
    };
  }, [crowdfundingContract, account, fetchCampaigns, loadTokenBalance]);

  // Filter and sort campaigns based on user selection
  const getFilteredCampaigns = useCallback(() => {
    let filtered = [];

    // Filter by tab selection
    if (activeTab === 'created') {
      filtered = createdCampaigns || [];
    } else if (activeTab === 'supported') {
      filtered = supportedCampaigns || [];
    } else {
      filtered = allCampaigns || [];
    }

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(campaign =>
        campaign.title?.toLowerCase().includes(term) ||
        campaign.description?.toLowerCase().includes(term) ||
        campaign.category?.toLowerCase().includes(term)
      );
    }

    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(campaign =>
        campaign.category?.toLowerCase() === categoryFilter.toLowerCase()
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch(sortBy) {
        case 'newest':
          return (b.deadline || 0) - (a.deadline || 0);
        case 'oldest':
          return (a.deadline || 0) - (b.deadline || 0);
        case 'mostFunded':
          return parseFloat(b.amountRaised || 0) - parseFloat(a.amountRaised || 0);
        case 'leastFunded':
          return parseFloat(a.amountRaised || 0) - parseFloat(b.amountRaised || 0);
        default:
          return 0;
      }
    });

    return filtered;
  }, [activeTab, allCampaigns, categoryFilter, createdCampaigns, searchTerm, sortBy, supportedCampaigns]);

  // Calculate campaign statistics
  const stats = {
    total: allCampaigns.length,
    successful: allCampaigns.filter(c => c.status === 'successful' || c.status === 'Successful').length,
    active: allCampaigns.filter(c => c.status === 'active' || c.status === 'Active').length,
    verified: allCampaigns.filter(c => c.verified).length
  };

  const filteredCampaigns = getFilteredCampaigns();
  const categories = [...new Set(allCampaigns.map(c => c.category))];

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Crowdfunding Platform</h1>
              <p className="mt-1 text-sm text-gray-500">Support innovative projects and ideas</p>
            </div>
            <button
              onClick={fetchCampaigns}
              disabled={loading}
              className="flex items-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Search and Filter Bar */}
          <div className="mb-6 bg-white p-4 rounded-lg shadow">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Search campaigns..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2">
                <div className="relative">
                  <select
                    className="appearance-none bg-white border border-gray-300 rounded-md pl-3 pr-8 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    {categories.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <Filter className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" />
                </div>

                <div className="relative">
                  <select
                    className="appearance-none bg-white border border-gray-300 rounded-md pl-3 pr-8 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="mostFunded">Most Funded</option>
                    <option value="leastFunded">Least Funded</option>
                  </select>
                  <ArrowUpDown className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-indigo-500 rounded-md p-3">
                    <Award className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Campaigns</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">{stats.total}</div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-green-500 rounded-md p-3">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Successful</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">{stats.successful}</div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0 bg-yellow-500 rounded-md p-3">
                    <Heart className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Active Campaigns</dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">{stats.active}</div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">CFRT Balance</p>
                    <p className="text-2xl font-bold mt-1">{tokenBalance} CFRT</p>
                    <p className="text-xs opacity-75 mt-1">Reward Tokens</p>
                  </div>
                  <Award className="h-8 w-8 opacity-75" />
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-6">
            <div className="sm:hidden">
              <label htmlFor="tabs" className="sr-only">Select a tab</label>
              <select
                id="tabs"
                name="tabs"
                className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
              >
                <option value="all">All Campaigns ({allCampaigns.length})</option>
                <option value="created">Created Campaigns ({createdCampaigns.length})</option>
                <option value="supported">Donated Campaigns ({supportedCampaigns.length})</option>
              </select>
            </div>
            <div className="hidden sm:block">
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                  <button
                    onClick={() => setActiveTab('all')}
                    className={`${activeTab === 'all' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    All Campaigns
                  </button>
                  <button
                    onClick={() => setActiveTab('created')}
                    className={`${activeTab === 'created' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    Created Campaigns ({createdCampaigns.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('supported')}
                    className={`${activeTab === 'supported' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  >
                    Donated Campaigns ({supportedCampaigns.length})
                  </button>
                </nav>
              </div>
            </div>
          </div>

          {/* Campaigns Grid */}
          <div>
            {filteredCampaigns.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-lg shadow">
                <Award className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No campaigns found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchTerm || categoryFilter !== 'all'
                    ? 'Try adjusting your search or filter criteria.'
                    : activeTab === 'created'
                      ? `You haven't created any campaigns yet, or campaigns aren't loading properly.`
                      : activeTab === 'supported'
                        ? `You haven't donated to any campaigns yet, or campaigns aren't loading properly.`
                        : `No campaigns are available, or there might be a connection issue.`}
                </p>

                {activeTab === 'created' && (
                  <div className="mt-6">
                    <Link
                      to="/create-campaign"
                      className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      <Plus className="-ml-1 mr-2 h-5 w-5" />
                      Create Your First Campaign
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCampaigns.map((campaign) => (
                  <CampaignCard key={campaign.id} campaign={campaign} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
