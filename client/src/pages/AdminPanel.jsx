import { useState, useEffect } from 'react'
import { Shield, DollarSign, Pause, Play, CheckCircle, BarChart3 } from 'lucide-react'
import { useWeb3 } from '../context/Web3Context'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import { formatEther, handleTxError, waitForTransaction, formatNumber } from '../utils/helpers'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const AdminPanel = () => {
  const { crowdfundingContract, account, isOwner } = useWeb3()
  const [loading, setLoading] = useState(true)
  const [platformFee, setPlatformFee] = useState(0)
  const [newFee, setNewFee] = useState('')
  const [accumulatedFees, setAccumulatedFees] = useState('0')
  const [isPaused, setIsPaused] = useState(false)
  const [campaigns, setCampaigns] = useState([])
  const [stats, setStats] = useState(null)
  const [chartData, setChartData] = useState([])
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (crowdfundingContract && isOwner) {
      loadAdminData()
    }
  }, [crowdfundingContract, isOwner])

  const loadAdminData = async () => {
    try {
      setLoading(true)

      // Load platform fee
      const fee = await crowdfundingContract.platformFeePercentage()
      setPlatformFee(Number(fee))
      setNewFee(Number(fee).toString())

      // Load accumulated fees
      const fees = await crowdfundingContract.accumulatedFees()
      setAccumulatedFees(fees.toString())

      // Check if contract is paused
      const paused = await crowdfundingContract.paused()
      setIsPaused(paused)

      // Load all campaigns
      const allCampaigns = await crowdfundingContract.getAllCampaigns()
      setCampaigns(allCampaigns)

      // Load platform stats
      const platformStats = await crowdfundingContract.getPlatformStats()
      setStats({
        totalCampaigns: platformStats[0].toString(),
        totalFundsRaised: platformStats[1].toString(),
        activeCampaigns: platformStats[2].toString(),
        successfulCampaigns: platformStats[3].toString(),
        verifiedCampaigns: platformStats[4].toString(),
      })

      // Prepare chart data
      prepareChartData(allCampaigns)
    } catch (error) {
      console.error('Error loading admin data:', error)
      toast.error('Failed to load admin panel')
    } finally {
      setLoading(false)
    }
  }

  const prepareChartData = (campaigns) => {
    // Status distribution
    const statusData = [
      { name: 'Active', value: 0, color: '#3b82f6' },
      { name: 'Successful', value: 0, color: '#10b981' },
      { name: 'Failed', value: 0, color: '#ef4444' },
      { name: 'Ended', value: 0, color: '#f59e0b' },
    ]

    campaigns.forEach((campaign) => {
      statusData[campaign.status].value++
    })

    setChartData(statusData)
  }

  const handleUpdateFee = async (e) => {
    e.preventDefault()
    if (Number(newFee) < 0 || Number(newFee) > 10) {
      toast.error('Fee must be between 0 and 10%')
      return
    }

    setUpdating(true)
    try {
      const tx = await crowdfundingContract.setPlatformFee(newFee)
      toast.loading('Updating platform fee...')
      await waitForTransaction(tx)
      
      toast.dismiss()
      toast.success('Platform fee updated!')
      
      setPlatformFee(Number(newFee))
    } catch (error) {
      toast.dismiss()
      toast.error(handleTxError(error))
    } finally {
      setUpdating(false)
    }
  }

  const handleWithdrawFees = async () => {
    setUpdating(true)
    try {
      const tx = await crowdfundingContract.withdrawPlatformFees()
      toast.loading('Withdrawing platform fees...')
      await waitForTransaction(tx)
      
      toast.dismiss()
      toast.success('Fees withdrawn successfully!')
      
      loadAdminData()
    } catch (error) {
      toast.dismiss()
      toast.error(handleTxError(error))
    } finally {
      setUpdating(false)
    }
  }

  const handleTogglePause = async () => {
    setUpdating(true)
    try {
      const tx = isPaused
        ? await crowdfundingContract.unpause()
        : await crowdfundingContract.pause()
      
      toast.loading(isPaused ? 'Unpausing contract...' : 'Pausing contract...')
      await waitForTransaction(tx)
      
      toast.dismiss()
      toast.success(isPaused ? 'Contract unpaused!' : 'Contract paused!')
      
      setIsPaused(!isPaused)
    } catch (error) {
      toast.dismiss()
      toast.error(handleTxError(error))
    } finally {
      setUpdating(false)
    }
  }

  const handleVerifyCampaign = async (campaignId) => {
    setUpdating(true)
    try {
      const tx = await crowdfundingContract.verifyCampaign(campaignId)
      toast.loading('Verifying campaign...')
      await waitForTransaction(tx)
      
      toast.dismiss()
      toast.success('Campaign verified!')
      
      loadAdminData()
    } catch (error) {
      toast.dismiss()
      toast.error(handleTxError(error))
    } finally {
      setUpdating(false)
    }
  }

  if (!account) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Admin Panel</h2>
        <p className="text-gray-600">Please connect your wallet</p>
      </div>
    )
  }

  if (!isOwner) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Shield size={64} className="mx-auto text-red-500 mb-4" />
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Access Denied</h2>
        <p className="text-gray-600">You don't have permission to access this page</p>
      </div>
    )
  }

  if (loading) {
    return <LoadingSpinner text="Loading admin panel..." />
  }

  const successRate = stats
    ? ((Number(stats.successfulCampaigns) / Number(stats.totalCampaigns)) * 100).toFixed(1)
    : 0

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center space-x-3">
          <Shield size={32} className="text-primary-600" />
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
        </div>
        <p className="text-gray-600 mt-2">Manage platform settings and monitor campaigns</p>
      </div>

      {/* Platform Status */}
      <div className="mb-8">
        <div
          className={`card ${
            isPaused
              ? 'bg-red-50 border-2 border-red-300'
              : 'bg-green-50 border-2 border-green-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Platform Status</h3>
              <p className={`text-2xl font-bold ${isPaused ? 'text-red-600' : 'text-green-600'}`}>
                {isPaused ? 'PAUSED' : 'ACTIVE'}
              </p>
            </div>
            <button
              onClick={handleTogglePause}
              disabled={updating}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors flex items-center space-x-2 ${
                isPaused
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {isPaused ? <Play size={20} /> : <Pause size={20} />}
              <span>{isPaused ? 'Unpause Contract' : 'Pause Contract'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Platform Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        <div className="card bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <p className="text-sm opacity-90">Total Campaigns</p>
          <p className="text-3xl font-bold mt-2">{stats?.totalCampaigns || 0}</p>
        </div>
        <div className="card bg-gradient-to-r from-green-500 to-green-600 text-white">
          <p className="text-sm opacity-90">Successful</p>
          <p className="text-3xl font-bold mt-2">{stats?.successfulCampaigns || 0}</p>
        </div>
        <div className="card bg-gradient-to-r from-purple-500 to-purple-600 text-white">
          <p className="text-sm opacity-90">Success Rate</p>
          <p className="text-3xl font-bold mt-2">{successRate}%</p>
        </div>
        <div className="card bg-gradient-to-r from-yellow-500 to-yellow-600 text-white">
          <p className="text-sm opacity-90">Verified</p>
          <p className="text-3xl font-bold mt-2">{stats?.verifiedCampaigns || 0}</p>
        </div>
        <div className="card bg-gradient-to-r from-indigo-500 to-indigo-600 text-white">
          <p className="text-sm opacity-90">Total Raised</p>
          <p className="text-2xl font-bold mt-2">
            {formatEther(stats?.totalFundsRaised || '0')} ETH
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Campaign Status Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${entry.value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Campaign Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Fee Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center space-x-2 mb-4">
            <DollarSign size={24} className="text-primary-600" />
            <h3 className="text-lg font-bold text-gray-900">Platform Fee Management</h3>
          </div>
          <form onSubmit={handleUpdateFee} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Current Fee: {platformFee}%
              </label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="input-field"
                placeholder="Enter new fee percentage"
              />
              <p className="text-xs text-gray-500 mt-1">Fee must be between 0% and 10%</p>
            </div>
            <button type="submit" disabled={updating} className="btn-primary w-full">
              {updating ? 'Updating...' : 'Update Fee'}
            </button>
          </form>
        </div>

        <div className="card bg-gradient-to-r from-green-50 to-emerald-50">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Accumulated Fees</h3>
          <p className="text-4xl font-bold text-green-600 mb-4">
            {formatEther(accumulatedFees)} ETH
          </p>
          <button
            onClick={handleWithdrawFees}
            disabled={updating || Number(accumulatedFees) === 0}
            className="btn-primary w-full"
          >
            {updating ? 'Withdrawing...' : 'Withdraw Fees'}
          </button>
        </div>
      </div>

      {/* Platform Status */}
      <div className="mb-8">
        <div
          className={`card ${
            isPaused
              ? 'bg-red-50 border-2 border-red-300'
              : 'bg-green-50 border-2 border-green-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Platform Status</h3>
              <p className={`text-2xl font-bold ${isPaused ? 'text-red-600' : 'text-green-600'}`}>
                {isPaused ? 'PAUSED' : 'ACTIVE'}
              </p>
            </div>
            <button
              onClick={handleTogglePause}
              disabled={updating}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors flex items-center space-x-2 ${
                isPaused
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {isPaused ? <Play size={20} /> : <Pause size={20} />}
              <span>{isPaused ? 'Unpause Contract' : 'Pause Contract'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Explanatory Note */}
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-8">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-yellow-700">
              <span className="font-medium">Platform Fee Collection:</span> Fees are automatically deducted (2%) only when campaign creators successfully withdraw funds from completed campaigns. This ensures fees are only collected from successful projects.
            </p>
          </div>
        </div>
      </div>

      {/* Campaign Management */}
      <div className="card">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Campaign Management</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Verified
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {campaigns.map((campaign) => (
                <tr key={campaign.id.toString()} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">
                    #{campaign.id.toString()}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate">
                    {campaign.title}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${
                        campaign.status === 0
                          ? 'badge-info'
                          : campaign.status === 1
                          ? 'badge-success'
                          : campaign.status === 2
                          ? 'badge-danger'
                          : 'badge-warning'
                      }`}
                    >
                      {['Active', 'Successful', 'Failed', 'Ended'][campaign.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {campaign.verified ? (
                      <CheckCircle size={20} className="text-green-600" />
                    ) : (
                      <span className="text-gray-400">No</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!campaign.verified && (
                      <button
                        onClick={() => handleVerifyCampaign(campaign.id)}
                        disabled={updating}
                        className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-semibold hover:bg-green-200 transition-colors"
                      >
                        Verify
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminPanel
