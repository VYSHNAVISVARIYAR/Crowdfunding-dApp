import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Clock, Users, Target, CheckCircle, TrendingUp, Award } from 'lucide-react'
import { useWeb3 } from '../context/Web3Context'
import ProgressBar from '../components/ProgressBar'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import {
  formatEther,
  formatTimeRemaining,
  formatStatus,
  getStatusColor,
  shortenAddress,
  calculateRewardTokens,
  handleTxError,
  waitForTransaction,
  parseEther,
} from '../utils/helpers'

const CampaignDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { crowdfundingContract, account } = useWeb3()
  const [campaign, setCampaign] = useState(null)
  const [contributors, setContributors] = useState([])
  const [userContribution, setUserContribution] = useState('0')
  const [contributionAmount, setContributionAmount] = useState('')
  const [loading, setLoading] = useState(true)
  const [contributing, setContributing] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)

  useEffect(() => {
    if (crowdfundingContract && id !== undefined) {
      loadCampaignDetails()
    }
  }, [crowdfundingContract, id])

  const loadCampaignDetails = async () => {
    if (!crowdfundingContract || !id) return;
    
    try {
      setLoading(true);
      
      // Convert id to number
      const campaignId = parseInt(id);
      if (isNaN(campaignId)) {
        throw new Error('Invalid campaign ID');
      }
      
      // Fetch campaign data
      const campaignData = await crowdfundingContract.campaigns(parseInt(id));
      
      // Check if campaign exists (assuming status 0 means not exists)
      if (!campaignData || campaignData.status === undefined) {
        throw new Error('Campaign not found');
      }
      
      // Convert BigInt values to strings for React state
      const formattedCampaign = {
        ...campaignData,
        title: campaignData.title || 'Untitled Campaign',
        description: campaignData.description || '',
        creator: campaignData.creator || '',
        imageUrl: campaignData.imageUrl || '',
        category: campaignData.category || 'Uncategorized',
        fundingGoal: campaignData.fundingGoal ? campaignData.fundingGoal.toString() : '0',
        fundsRaised: campaignData.amountRaised ? campaignData.amountRaised.toString() : '0',
        deadline: campaignData.deadline && Number(campaignData.deadline.toString()) > 0 ? Number(campaignData.deadline.toString()) * 1000 : Date.now() + (30 * 24 * 60 * 60 * 1000),
        status: campaignData.status ? Number(campaignData.status.toString()) : 0,
        contributorsCount: campaignData.contributorsCount ? Number(campaignData.contributorsCount.toString()) : 0,
        fundsWithdrawn: campaignData.fundsWithdrawn || false,
        verified: campaignData.verified || false
      };
      
      setCampaign(formattedCampaign);

      // Load contributors
      try {
        const contributorsList = await crowdfundingContract.getCampaignContributors(campaignId);
        // Filter out invalid addresses
        const validContributors = contributorsList.filter(addr => addr && typeof addr === 'string' && addr.startsWith('0x'));
        setContributors(validContributors);
      } catch (error) {
        console.error('Error loading contributors:', error);
        toast.error('Failed to load contributors');
      }

      // Load user contribution
      if (account) {
        try {
          const contribution = await crowdfundingContract.getUserContribution(parseInt(id), account);
          setUserContribution(contribution.toString());
        } catch (error) {
          console.error('Error loading user contribution:', error);
          setUserContribution('0');
        }
      }
    } catch (error) {
      console.error('Error loading campaign:', error)
      toast.error('Failed to load campaign details')
    } finally {
      setLoading(false)
    }
  }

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
      const amountWei = parseEther(contributionAmount);
      
      // Get gas estimate
      const gasEstimate = await crowdfundingContract.contribute.estimateGas(
        parseInt(id),
        { value: amountWei }
      );
      
      // Add 20% buffer to gas estimate
      const gasLimit = (gasEstimate * 120n) / 100n;
      
      toast.loading('Please confirm the transaction in MetaMask...', { id: toastId });
      
      // Send the transaction
      const tx = await crowdfundingContract.contribute(parseInt(id), {
        value: amountWei,
        gasLimit
      });

      toast.loading('Processing your contribution...', { id: toastId });
      
      // Wait for transaction to be mined
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        toast.success('Contribution successful!', { id: toastId });
        setContributionAmount('');
        await loadCampaignDetails();
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('Contribution error:', error);
      toast.error(handleTxError(error), { id: toastId });
    } finally {
      setContributing(false);
    }
  }

  const handleWithdraw = async () => {
    setWithdrawing(true)
    try {
      const tx = await crowdfundingContract.withdrawFunds(parseInt(id))
      
      toast.loading('Withdrawing funds...')
      await waitForTransaction(tx)
      
      toast.dismiss()
      toast.success('Funds withdrawn successfully!')
      
      loadCampaignDetails()
    } catch (error) {
      toast.dismiss()
      toast.error(handleTxError(error))
    } finally {
      setWithdrawing(false)
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading campaign details..." />
  }

  if (!campaign) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-gray-600">Campaign not found</p>
      </div>
    )
  }

  const isCreator = account && campaign.creator && campaign.creator.toLowerCase() === account.toLowerCase()
  const canWithdraw = isCreator && !campaign.fundsWithdrawn && Number(campaign.fundsRaised) > 0

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 text-primary-600 hover:text-primary-700 font-semibold"
      >
        ← Back to Campaigns
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Campaign Header */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-3xl font-bold text-gray-900">{campaign.title}</h1>
              <span className={`${getStatusColor(campaign.status)} badge`}>
                {formatStatus(campaign.status)}
              </span>
            </div>

            {campaign.category && (
              <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 text-sm rounded-full mb-4">
                {campaign.category}
              </span>
            )}

            {campaign.verified && (
              <div className="inline-block bg-green-500 text-white px-4 py-2 rounded-full flex items-center space-x-2 mb-4 ml-2">
                <CheckCircle size={20} />
                <span className="font-semibold">Verified Campaign</span>
              </div>
            )}

            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {campaign.description}
            </p>
          </div>

          {/* Creator Info */}
          <div className="card">
            <h3 className="text-lg font-bold text-gray-900 mb-3">Campaign Creator</h3>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                {campaign.creator ? campaign.creator.slice(2, 4).toUpperCase() : '??'}
              </div>
              <div>
                <p className="font-semibold text-gray-900">{campaign.creator ? shortenAddress(campaign.creator) : 'Unknown'}</p>
                {isCreator && <span className="text-sm text-primary-600">You</span>}
              </div>
            </div>
          </div>

          {/* Contributors List */}
          {contributors.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Contributors ({contributors.length})
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {contributors.map((contributor, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <span className="font-medium text-gray-900">
                      {shortenAddress(contributor)}
                    </span>
                    {contributor && contributor.toLowerCase() === account?.toLowerCase() && (
                      <span className="text-sm text-primary-600">You</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Campaign Stats */}
          <div className="card">
            <ProgressBar raised={campaign.fundsRaised} goal={campaign.fundingGoal} />
            
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div>
                <div className="flex items-center space-x-2 text-gray-600 mb-1">
                  <Users size={18} />
                  <span className="text-sm">Backers</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {campaign.contributorsCount.toString()}
                </p>
              </div>
              <div>
                <div className="flex items-center space-x-2 text-gray-600 mb-1">
                  <Clock size={18} />
                  <span className="text-sm">Time Left</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {formatTimeRemaining(campaign.deadline)}
                </p>
              </div>
            </div>
          </div>

          {/* Contribution Form */}
          {campaign.status === 0 && account && !isCreator && (
            <div className="card">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Support This Campaign</h3>
              <form onSubmit={handleContribute} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Contribution Amount (ETH)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    value={contributionAmount}
                    onChange={(e) => setContributionAmount(e.target.value)}
                    placeholder="0.1"
                    className="input-field"
                    required
                  />
                </div>

                {contributionAmount && (
                  <div className="bg-primary-50 p-3 rounded-lg">
                    <div className="flex items-center space-x-2 text-primary-700">
                      <Award size={18} />
                      <span className="text-sm font-semibold">
                        You'll receive {calculateRewardTokens(contributionAmount)} CFRT tokens
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={contributing}
                  className="btn-primary w-full"
                >
                  {contributing ? 'Contributing...' : 'Contribute Now'}
                </button>
              </form>
            </div>
          )}

          {/* Your Contribution */}
          {Number(userContribution) > 0 && (
            <div className="card bg-gradient-to-r from-primary-50 to-blue-50">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Your Contribution</h3>
              <p className="text-3xl font-bold text-primary-600">
                {formatEther(userContribution)} ETH
              </p>
              <p className="text-sm text-gray-600 mt-2">
                Thank you for your support! 🎉
              </p>
            </div>
          )}

          {/* Withdraw Button for Creator */}
          {canWithdraw && (
            <div className="card">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Creator Actions</h3>
              <button
                onClick={handleWithdraw}
                disabled={withdrawing}
                className="btn-primary w-full"
              >
                {withdrawing ? 'Withdrawing...' : 'Withdraw Funds'}
              </button>
              <p className="text-xs text-gray-600 mt-2">
                Platform fee: 2% will be deducted
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CampaignDetail
