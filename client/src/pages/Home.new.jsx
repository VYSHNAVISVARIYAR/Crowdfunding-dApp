import { useState, useEffect } from 'react'
import { Search, Filter, TrendingUp } from 'lucide-react'
import { useWeb3 } from '../context/Web3Context'
import CampaignCard from '../components/CampaignCard'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'

const Home = () => {
  const { crowdfundingContract, account } = useWeb3()
  const [campaigns, setCampaigns] = useState([])
  const [filteredCampaigns, setFilteredCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('recent')
  const [stats, setStats] = useState(null)

  const categories = ['all', 'Technology', 'Art', 'Music', 'Gaming', 'Education', 'Health', 'Other']

  useEffect(() => {
    if (crowdfundingContract) {
      loadCampaigns()
      loadStats()
    }
  }, [crowdfundingContract])

  useEffect(() => {
    filterAndSortCampaigns()
  }, [campaigns, searchTerm, categoryFilter, statusFilter, sortBy])

  const loadCampaigns = async () => {
    try {
      setLoading(true)
      
      // Check if the contract has the getAllCampaigns method
      if (!crowdfundingContract.getAllCampaigns) {
        console.warn('getAllCampaigns method not found in contract')
        toast.error('This feature is not available in the current contract')
        setCampaigns([])
        return
      }
      
      const allCampaigns = await crowdfundingContract.getAllCampaigns()
      setCampaigns(allCampaigns)
    } catch (error) {
      console.error('Error loading campaigns:', error)
      toast.error('Failed to load campaigns')
      setCampaigns([]) // Set empty array to prevent render errors
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      // Check if the contract has the getPlatformStats method
      if (!crowdfundingContract.getPlatformStats) {
        console.warn('getPlatformStats method not found in contract')
        setStats({
          totalCampaigns: '0',
          totalFundsRaised: '0',
          activeCampaigns: '0',
          totalBackers: '0'
        })
        return
      }
      
      const platformStats = await crowdfundingContract.getPlatformStats()
      // Handle different return formats - array or object
      const statsData = Array.isArray(platformStats) 
        ? {
            totalCampaigns: platformStats[0]?.toString() || '0',
            totalFundsRaised: platformStats[1]?.toString() || '0',
            activeCampaigns: platformStats[2]?.toString() || '0',
            totalBackers: platformStats[3]?.toString() || '0'
          }
        : {
            totalCampaigns: platformStats.totalCampaigns?.toString() || '0',
            totalFundsRaised: platformStats.totalFundsRaised?.toString() || '0',
            activeCampaigns: platformStats.activeCampaigns?.toString() || '0',
            totalBackers: platformStats.totalBackers?.toString() || '0'
          }
      
      setStats(statsData)
    } catch (error) {
      console.error('Error loading platform stats:', error)
      toast.error('Failed to load platform statistics')
    }
  }

  const filterAndSortCampaigns = () => {
    let result = [...campaigns]

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      result = result.filter(campaign => 
        campaign.title.toLowerCase().includes(term) ||
        campaign.description.toLowerCase().includes(term)
      )
    }

    // Apply category filter
    if (categoryFilter !== 'all') {
      result = result.filter(campaign => campaign.category === categoryFilter)
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      const now = Math.floor(Date.now() / 1000)
      result = result.filter(campaign => {
        if (statusFilter === 'active') {
          return campaign.deadline > now && !campaign.isCompleted && !campaign.isCancelled
        } else if (statusFilter === 'completed') {
          return campaign.deadline <= now || campaign.isCompleted
        } else if (statusFilter === 'cancelled') {
          return campaign.isCancelled
        }
        return true
      })
    }

    // Apply sorting
    result.sort((a, b) => {
      if (sortBy === 'recent') {
        return b.createdAt - a.createdAt
      } else if (sortBy === 'trending') {
        return b.amountRaised - a.amountRaised
      } else if (sortBy === 'ending') {
        return a.deadline - b.deadline
      }
      return 0
    })

    setFilteredCampaigns(result)
  }

  if (loading && campaigns.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="container px-4 py-8 mx-auto">
      {/* Stats Section */}
      {stats && (
        <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="p-6 bg-white rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Campaigns</h3>
            <p className="mt-1 text-3xl font-semibold text-gray-900">
              {stats.totalCampaigns}
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Raised</h3>
            <p className="mt-1 text-3xl font-semibold text-gray-900">
              ${parseFloat(ethers.utils.formatEther(stats.totalFundsRaised)).toFixed(2)}
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Active Campaigns</h3>
            <p className="mt-1 text-3xl font-semibold text-gray-900">
              {stats.activeCampaigns}
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Backers</h3>
            <p className="mt-1 text-3xl font-semibold text-gray-900">
              {stats.totalBackers}
            </p>
          </div>
        </div>
      )}

      {/* Search and Filter Section */}
      <div className="flex flex-col mb-8 space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
        <div className="relative flex-1 max-w-2xl">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="w-5 h-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="w-full py-2 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="Search campaigns..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center space-x-2">
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-2 pl-3 pr-8 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category.toLowerCase()}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 pl-3 pr-8 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="py-2 pl-3 pr-8 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="recent">Most Recent</option>
              <option value="trending">Trending</option>
              <option value="ending">Ending Soon</option>
            </select>
          </div>
        </div>
      </div>

      {/* Campaigns Grid */}
      {filteredCampaigns.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCampaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="p-4 mb-4 bg-blue-100 rounded-full">
            <Search className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">No campaigns found</h3>
          <p className="text-gray-500">
            {searchTerm || categoryFilter !== 'all' || statusFilter !== 'all'
              ? 'Try adjusting your search or filter criteria'
              : 'There are no campaigns available at the moment. Check back later!'}
          </p>
        </div>
      )}
    </div>
  )
}

export default Home
