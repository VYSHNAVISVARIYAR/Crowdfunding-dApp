import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  TrendingUp,
  Users,
  Target,
  Clock,
  Award,
  DollarSign,
  BarChart3
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWeb3 } from '../context/Web3Context'
import { formatEther } from '../utils/helpers'
import LoadingSpinner from '../components/LoadingSpinner'
import CampaignCard from '../components/CampaignCard'
import toast from 'react-hot-toast'

const Dashboard = () => {
  const { crowdfundingContract, account } = useWeb3()

  // State management
  const [loading, setLoading] = useState(true)
  const [campaigns, setCampaigns] = useState([])
  const [stats, setStats] = useState({
    totalCampaigns: 0,
    totalFundsRaised: '0',
    activeCampaigns: 0,
    successfulCampaigns: 0
  })

  // UI state

  // Load dashboard data
  const loadDashboardData = useCallback(async () => {
    if (!crowdfundingContract) return

    try {
      setLoading(true)

      // Get platform statistics directly from contract
      try {
        const [totalCampaigns, totalFundsRaised, activeCampaigns, successfulCampaigns, verifiedCampaigns] = await crowdfundingContract.getPlatformStats()

        setStats({
          totalCampaigns: totalCampaigns.toString(),
          totalFundsRaised: formatEther(totalFundsRaised.toString()),
          activeCampaigns: activeCampaigns.toString(),
          successfulCampaigns: successfulCampaigns.toString()
        })

        console.log('Platform stats loaded:', {
          totalCampaigns: totalCampaigns.toString(),
          totalFundsRaised: formatEther(totalFundsRaised.toString()),
          activeCampaigns: activeCampaigns.toString(),
          successfulCampaigns: successfulCampaigns.toString()
        })
      } catch (statsError) {
        console.warn('Could not get platform stats:', statsError)
        // Fallback to calculating from campaigns if getPlatformStats fails
        await loadCampaignsAndCalculateStats()
        return
      }

      // Load campaigns for display
      await loadCampaignsAndCalculateStats()

    } catch (error) {
      console.error('Error loading dashboard:', error)
      toast.error('Failed to load dashboard data')

      // Show empty state on error
      setCampaigns([])
      setStats({
        totalCampaigns: '0',
        totalFundsRaised: '0',
        activeCampaigns: '0',
        successfulCampaigns: '0'
      })
    } finally {
      setLoading(false)
    }
  }, [crowdfundingContract, formatEther])

  // Load campaigns for display (separate from stats)
  const loadCampaignsAndCalculateStats = async () => {
    // Get total campaigns count
    let totalCampaigns = 0
    try {
      const totalResult = await crowdfundingContract.totalCampaigns
      totalCampaigns = Number(totalResult?.toString() || 0)
    } catch (error) {
      console.warn('Could not get total campaigns:', error)
    }

    // If no campaigns exist, show empty state
    if (totalCampaigns === 0) {
      setCampaigns([])
      return
    }

    // Load campaigns in batches
    const batchSize = 10
    const loadedCampaigns = []

    for (let i = 0; i < totalCampaigns && i < 50; i += batchSize) {
      const batch = []
      for (let j = i; j < Math.min(i + batchSize, totalCampaigns); j++) {
        try {
          const campaign = await crowdfundingContract.campaigns(j)
          if (campaign && campaign.title) {
            batch.push(formatCampaignData(campaign, j))
          }
        } catch (error) {
          console.warn(`Failed to load campaign ${j}:`, error)
        }
      }

      if (batch.length > 0) {
        loadedCampaigns.push(...batch)
      }
    }

    // Update state
    setCampaigns(loadedCampaigns)
  }

  // Format campaign data from contract
  const formatCampaignData = (campaign, id) => {
    const now = Date.now() / 1000
    const deadline = Number(campaign.deadline?.toString() || 0)
    const hasEnded = deadline <= now

    // Trust the contract's status field - don't override it!
    let status = 'ended' // default fallback
    switch (Number(campaign.status?.toString() || 0)) {
      case 0:
        status = 'active'
        break
      case 1:
        status = 'successful'
        break
      case 2:
        status = 'failed'
        break
      case 3:
        status = 'ended'
        break
      default:
        status = 'ended'
    }

    return {
      id,
      title: campaign.title || `Campaign #${id + 1}`,
      description: campaign.description || 'No description provided',
      category: campaign.category || 'General',
      creator: campaign.creator,
      fundingGoal: formatEther(campaign.fundingGoal?.toString() || '0'),
      fundsRaised: formatEther(campaign.amountRaised?.toString() || '0'),
      deadline,
      status,
      contributorsCount: Number(campaign.contributorsCount?.toString() || 0),
      verified: campaign.verified || false,
      progress: campaign.fundingGoal ?
        (Number(campaign.amountRaised?.toString() || 0) / Number(campaign.fundingGoal?.toString() || 1)) * 100 : 0
    }
  }

  // Filter and sort campaigns
  const filteredAndSortedCampaigns = campaigns

  // Load data on mount and when contract changes
  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner text="Loading dashboard..." />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">All Campaigns</h1>
              <p className="text-gray-600 mt-1">Discover and support all crowdfunding projects</p>
            </div>

            <div className="flex items-center space-x-4">
              <Link
                to="/create-campaign"
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center"
              >
                <Plus size={20} className="mr-2" />
                Create Campaign
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Campaigns</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalCampaigns}</p>
                <p className="text-xs text-gray-500">In the dApp</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Funds Raised</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalFundsRaised} ETH</p>
                <p className="text-xs text-gray-500">Across all campaigns</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Campaigns</p>
                <p className="text-2xl font-bold text-gray-900">{stats.activeCampaigns}</p>
                <p className="text-xs text-gray-500">Currently fundraising</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Award className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Successful Campaigns</p>
                <p className="text-2xl font-bold text-gray-900">{stats.successfulCampaigns}</p>
                <p className="text-xs text-gray-500">Reached their goals</p>
              </div>
            </div>
          </div>
        </div>

        {/* Results count and refresh */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-gray-600">
            Showing all {campaigns.length} campaigns
          </p>

          <button
            onClick={loadDashboardData}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Refresh
          </button>
        </div>

        {/* Campaigns Grid */}
        {filteredAndSortedCampaigns.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm">
            <Award className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns found</h3>
            <p className="text-gray-600 mb-6">
              No campaigns have been created yet. Be the first to create a campaign and make a difference!
            </p>
            <Link
              to="/create-campaign"
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Create First Campaign
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedCampaigns.map(campaign => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
