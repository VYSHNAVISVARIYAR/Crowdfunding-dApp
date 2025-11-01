import { useState, useEffect } from 'react';
import { useWeb3 } from '../../context/Web3Context';
import { formatEther } from '../../utils/helpers';
import { Shield, Settings, BarChart2, AlertCircle, CheckCircle } from 'lucide-react';
import AdminStats from '../../components/admin/AdminStats';
import FeeManagement from '../../components/admin/FeeManagement';
import CampaignVerification from '../../components/admin/CampaignVerification';
import ContractControls from '../../components/admin/ContractControls';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';

const AdminPanel = () => {
  const { crowdfundingContract, account, isAdmin, loading: web3Loading } = useWeb3();
  const [activeTab, setActiveTab] = useState('stats');
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalFees: '0',
    totalCampaigns: 0,
    totalContributions: 0,
    totalVolume: '0',
  });

  useEffect(() => {
    if (crowdfundingContract && isAdmin) {
      loadAdminData();
    }
  }, [crowdfundingContract, isAdmin]);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      
      // Get contract state
      const [
        paused,
        totalFees,
        totalCampaigns,
        totalContributions,
        totalVolume
      ] = await Promise.all([
        crowdfundingContract.paused ? crowdfundingContract.paused() : false,
        crowdfundingContract.platformFeesCollected ? 
          crowdfundingContract.platformFeesCollected() : '0',
        crowdfundingContract.totalCampaigns ? 
          Number(await crowdfundingContract.totalCampaigns()) : 0,
        // Additional stats would go here
      ]);

      setIsPaused(!!paused);
      setStats({
        totalFees: totalFees?.toString() || '0',
        totalCampaigns: Number(totalCampaigns) || 0,
        totalContributions: Number(totalContributions) || 0,
        totalVolume: totalVolume?.toString() || '0',
      });
      
    } catch (error) {
      console.error('Error loading admin data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  if (web3Loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!account) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Please connect your wallet to access the admin panel.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">
                You do not have permission to access the admin panel.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
        <p className="text-gray-600">Manage platform settings and view analytics</p>
        
        {isPaused && (
          <div className="mt-4 bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  The contract is currently <span className="font-semibold">paused</span>. Some functionality may be limited.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stats Overview */}
      <AdminStats stats={stats} isPaused={isPaused} />

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-8">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('stats')}
            className={`${activeTab === 'stats' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <BarChart2 className="mr-2 h-5 w-5" />
            Analytics
          </button>
          <button
            onClick={() => setActiveTab('fees')}
            className={`${activeTab === 'fees' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <Settings className="mr-2 h-5 w-5" />
            Fee Management
          </button>
          <button
            onClick={() => setActiveTab('verify')}
            className={`${activeTab === 'verify' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <CheckCircle className="mr-2 h-5 w-5" />
            Verify Campaigns
          </button>
          <button
            onClick={() => setActiveTab('controls')}
            className={`${activeTab === 'controls' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <Shield className="mr-2 h-5 w-5" />
            Contract Controls
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white shadow rounded-lg p-6">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            {activeTab === 'stats' && <AdminStats stats={stats} isPaused={isPaused} detailed />}
            {activeTab === 'fees' && <FeeManagement />}
            {activeTab === 'verify' && <CampaignVerification />}
            {activeTab === 'controls' && <ContractControls isPaused={isPaused} onPauseToggle={loadAdminData} />}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
