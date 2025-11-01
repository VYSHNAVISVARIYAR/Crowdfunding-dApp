import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, CheckCircle, Heart, DollarSign } from 'lucide-react';
import { formatEther } from 'ethers';
import { calculateProgress, formatTimeRemaining } from '../utils/helpers';
import DonationModal from './DonationModal';
import { useWeb3 } from '../context/Web3Context';

const CampaignCard = ({ campaign, onClick }) => {
  const { account, connectWallet } = useWeb3();
  const [showDonationModal, setShowDonationModal] = useState(false);
  const progress = calculateProgress(campaign.amountRaised || campaign.raised, campaign.goal);

  // Trust the contract status - don't override it!
  const status = campaign.status || 'ended';

  const statusColors = {
    active: 'bg-green-100 text-green-800',
    successful: 'bg-blue-100 text-blue-800',
    failed: 'bg-red-100 text-red-800',
    ended: 'bg-gray-100 text-gray-800',
    Active: 'bg-green-100 text-green-800',
    Successful: 'bg-blue-100 text-blue-800',
    Failed: 'bg-red-100 text-red-800',
    Ended: 'bg-gray-100 text-gray-800',
  };

  const handleCardClick = (e) => {
    // Don't navigate if clicking on donate button or modal
    if (e.target.closest('.donate-button') || e.target.closest('.donation-modal')) {
      return;
    }
    onClick();
  };

  const handleDonateClick = (e) => {
    e.stopPropagation();
    setShowDonationModal(true);
  };

  return (
    <>
      <div
        onClick={handleCardClick}
        className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 cursor-pointer h-full flex flex-col"
      >
        {/* Campaign Header with Status Badges */}
        <div className="p-5 pb-3">
          {/* Status Badge */}
          <div className={`inline-block px-2 py-1 rounded-full text-xs font-medium mb-3 ${statusColors[status]}`}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </div>

          {/* Donation Badge */}
          {campaign.hasDonated && (
            <div className="inline-block bg-pink-500 text-white px-2 py-1 rounded-full flex items-center text-xs ml-2">
              <Heart size={14} className="mr-1" />
              <span>Donated</span>
            </div>
          )}
        </div>

        {/* Campaign Details */}
        <div className="p-5 flex-1 flex flex-col">
          <div className="mb-3">
            <h3 className="text-xl font-bold text-gray-900 mb-1 line-clamp-2 h-14">
              {campaign.title}
            </h3>
            <p className="text-sm text-gray-500 line-clamp-2 mb-3">
              {campaign.description}
            </p>
          </div>

          {/* Category */}
          {campaign.category && (
            <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full mb-4 self-start">
              {campaign.category}
            </span>
          )}

          {/* Progress Bar */}
          <div className="mt-auto">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-semibold text-gray-900">
                {campaign.amountRaised || campaign.raised || '0'} ETH
              </span>
              <span className="text-gray-500">
                of {campaign.goal || '0'} ETH
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{progress.toFixed(1)}% funded</span>
              <span>{campaign.donators || campaign.contributorsCount || 0} backers</span>
            </div>
          </div>

          {/* Deadline */}
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-sm text-gray-500">
            <Clock size={14} className="mr-1.5" />
            <span>
              {status === 'active' || status === 'Active'
                ? (() => {
                    const deadline = campaign.deadline || (Date.now() + 30 * 24 * 60 * 60 * 1000);
                    const timeRemaining = formatTimeRemaining(deadline);
                    return timeRemaining === 'Invalid date' ? 'No deadline set' : `${timeRemaining} left`;
                  })()
                : status === 'successful' || status === 'Successful' ? 'Funded'
                : status === 'failed' || status === 'Failed' ? 'Failed'
                : 'Ended'
              }
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-5 pt-0 flex gap-2">
          <Link
            to={`/campaign/${campaign.id}`}
            className="flex-1 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors text-center"
            onClick={(e) => e.stopPropagation()}
          >
            View Details
          </Link>

          {/* Donate Button - Show for active campaigns */}
          {(status === 'active' || status === 'Active') && account && (
            <button
              onClick={handleDonateClick}
              className="donate-button bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center"
              title="Donate to this campaign"
            >
              <DollarSign size={16} className="mr-1" />
              Donate
            </button>
          )}
        </div>
      </div>

      {/* Donation Modal */}
      <DonationModal
        campaign={campaign}
        isOpen={showDonationModal}
        onClose={() => setShowDonationModal(false)}
      />
    </>
  );
};

export default CampaignCard;
