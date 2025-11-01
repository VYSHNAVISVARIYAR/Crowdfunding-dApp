import { BarChart2, DollarSign, Tag, PieChart, Clock } from 'lucide-react';

const StatCard = ({ icon: Icon, title, value, subtext, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    yellow: 'bg-yellow-100 text-yellow-600',
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex items-center">
        <div className={`p-3 rounded-full ${colors[color]} mr-4`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtext && <p className="text-xs text-gray-500 mt-1">{subtext}</p>}
        </div>
      </div>
    </div>
  );
};

const AdminStats = ({ stats, isPaused, detailed = false }) => {
  const { totalFees, totalCampaigns, totalContributions, totalVolume } = stats;

  return (
    <div className="mb-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard 
          icon={DollarSign} 
          title="Total Fees Collected" 
          value={`${parseFloat(totalFees / 1e18).toFixed(4)} ETH`}
          color="green"
        />
        <StatCard 
          icon={Tag} 
          title="Total Campaigns" 
          value={totalCampaigns}
          color="blue"
        />
        <StatCard 
          icon={PieChart} 
          title="Total Contributions" 
          value={totalContributions.toLocaleString()}
          color="purple"
        />
        <StatCard 
          icon={BarChart2} 
          title="Total Volume" 
          value={`${parseFloat(totalVolume / 1e18).toFixed(2)} ETH`}
          subtext={isPaused ? 'Contract Paused' : 'Active'}
          color={isPaused ? 'yellow' : 'green'}
        />
      </div>

      {detailed && (
        <div className="bg-white p-6 rounded-lg shadow mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Platform Analytics</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2">Platform Status</h4>
              <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${isPaused ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                {isPaused ? 'Paused' : 'Active'}
              </div>
              <p className="mt-2 text-sm text-gray-500">
                {isPaused 
                  ? 'The platform is currently paused. Some functionality may be limited.'
                  : 'The platform is operating normally.'}
              </p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2">Recent Activity</h4>
              <div className="space-y-2">
                <p className="text-sm text-gray-700">
                  {totalCampaigns} total campaigns created
                </p>
                <p className="text-sm text-gray-700">
                  {totalContributions} total contributions made
                </p>
                <p className="text-sm text-gray-700">
                  {parseFloat(totalVolume / 1e18).toFixed(2)} ETH total volume
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStats;
