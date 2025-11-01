import { useState, useEffect } from 'react';
import { useWeb3 } from '../../context/Web3Context';
import { formatEther } from '../../utils/helpers';
import { CheckCircle, XCircle, Search, AlertCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const CampaignVerification = () => {
  const { crowdfundingContract } = useWeb3();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, verified, rejected
  const [verifying, setVerifying] = useState({});

  useEffect(() => {
    if (crowdfundingContract) {
      loadCampaigns();
    }
  }, [crowdfundingContract]);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      const totalCampaigns = await crowdfundingContract.totalCampaigns();
      const campaignPromises = [];
      
      for (let i = 0; i < totalCampaigns; i++) {
        campaignPromises.push(
          crowdfundingContract.campaigns(i).then(campaign => ({
            id: i,
            title: campaign.title || 'Untitled Campaign',
            creator: campaign.creator,
            verified: campaign.verified,
            status: campaign.status, // 0 = Active, 1 = Successful, 2 = Failed
            fundingGoal: campaign.fundingGoal?.toString(),
            fundsRaised: campaign.fundsRaised?.toString(),
            deadline: Number(campaign.deadline?.toString() || '0') * 1000,
          }))
        );
      }
      
      const loadedCampaigns = await Promise.all(campaignPromises);
      setCampaigns(loadedCampaigns);
    } catch (error) {
      console.error('Error loading campaigns:', error);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (campaignId, verify = true) => {
    try {
      setVerifying(prev => ({ ...prev, [campaignId]: true }));
      
      const tx = verify 
        ? await crowdfundingContract.verifyCampaign(campaignId, true)
        : await crowdfundingContract.verifyCampaign(campaignId, false);
      
      await tx.wait();
      
      // Update local state
      setCampaigns(prev => 
        prev.map(camp => 
          camp.id === campaignId 
            ? { ...camp, verified: verify } 
            : camp
        )
      );
      
      toast.success(`Campaign ${verify ? 'verified' : 'rejected'} successfully`);
    } catch (error) {
      console.error(`Error ${verify ? 'verifying' : 'rejecting'} campaign:`, error);
      toast.error(`Failed to ${verify ? 'verify' : 'reject'} campaign`);
    } finally {
      setVerifying(prev => ({ ...prev, [campaignId]: false }));
    }
  };

  const filteredCampaigns = campaigns.filter(campaign => {
    // Apply search filter
    const matchesSearch = 
      campaign.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      campaign.creator.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Apply status filter
    const matchesFilter = 
      filter === 'all' ||
      (filter === 'pending' && !campaign.verified) ||
      (filter === 'verified' && campaign.verified) ||
      (filter === 'rejected' && campaign.verified === false);
    
    return matchesSearch && matchesFilter;
  });

  const getStatusBadge = (campaign) => {
    if (campaign.verified === true) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="mr-1 h-3 w-3" />
          Verified
        </span>
      );
    } else if (campaign.verified === false) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <XCircle className="mr-1 h-3 w-3" />
          Rejected
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Clock className="mr-1 h-3 w-3" />
          Pending
        </span>
      );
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative rounded-md shadow-sm flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md p-2 border"
            placeholder="Search campaigns or creators..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="flex space-x-2">
          <select
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Campaigns</option>
            <option value="pending">Pending Review</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {filteredCampaigns.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-lg font-medium text-gray-900">No campaigns found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchQuery 
              ? 'No campaigns match your search criteria.' 
              : filter === 'all' 
                ? 'There are no campaigns to display.' 
                : `There are no ${filter} campaigns.`}
          </p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {filteredCampaigns.map((campaign) => (
              <li key={campaign.id}>
                <div className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center">
                        <h3 className="text-lg font-medium text-gray-900 truncate">
                          {campaign.title}
                        </h3>
                        <div className="ml-2">
                          {getStatusBadge(campaign)}
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-gray-500 truncate">
                        Creator: {`${campaign.creator.substring(0, 6)}...${campaign.creator.substring(38)}`}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Goal: {formatEther(campaign.fundingGoal)} ETH
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Raised: {formatEther(campaign.fundsRaised)} ETH
                        </span>
                      </div>
                    </div>
                    <div className="ml-4 flex-shrink-0 flex space-x-2">
                      {campaign.verified === undefined && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleVerify(campaign.id, true)}
                            disabled={verifying[campaign.id]}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {verifying[campaign.id] === 'verify' ? 'Verifying...' : 'Verify'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerify(campaign.id, false)}
                            disabled={verifying[campaign.id]}
                            className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {verifying[campaign.id] === 'reject' ? 'Rejecting...' : 'Reject'}
                          </button>
                        </>
                      )}
                      <a
                        href={`/campaigns/${campaign.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        View
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CampaignVerification;
