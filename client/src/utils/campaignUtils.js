import { ethers } from 'ethers';
import { formatEther } from 'ethers';
import { formatTimeRemaining } from './helpers';

// Simple in-memory cache
const campaignCache = new Map();
const CACHE_TTL = 30 * 1000; // 30 seconds (reduced for better responsiveness)

// Expose cache globally for debugging
if (typeof window !== 'undefined') {
  window.campaignCache = campaignCache;
  window.clearCampaignCache = () => campaignCache.clear();
}

// Batch size for fetching campaigns - reduced for better reliability
const BATCH_SIZE = 3;

// Helper to process a batch of campaign IDs
const processBatch = async (contract, batch, account) => {
  console.log(`🔄 UTILS: processBatch starting with ${batch.length} campaigns:`, batch);

  const batchPromises = batch.map(async (id) => {
    try {
      console.log(`🔄 UTILS: Fetching campaign ${id}...`);
      const campaignData = await contract.campaigns(id);
      console.log(`✅ UTILS: Campaign ${id} raw data:`, campaignData);

      // Validate campaign data - skip if corrupted
      if (!campaignData || !campaignData.creator || campaignData.creator === '0x0000000000000000000000000000000000000000') {
        console.warn(`⚠️ UTILS: Invalid or empty campaign data for ID ${id}, skipping`);
        return null;
      }

      let donators = [];
      try {
        const contributors = await contract.getCampaignContributors(id);
        donators = contributors || [];
        console.log(`✅ UTILS: Campaign ${id} has ${donators.length} contributors`);
      } catch (err) {
        console.warn(`⚠️ UTILS: Error getting contributors for campaign ${id}:`, err);
      }

      const hasDonated = account ? donators.some(addr => addr.toLowerCase() === account.toLowerCase()) : false;

      // Get user's contribution if they donated
      let userContribution = '0';
      if (hasDonated && account) {
        try {
          const contribution = await contract.getUserContribution(id, account);
          userContribution = formatEther(contribution.toString());
        } catch (err) {
          console.warn(`⚠️ UTILS: Error getting user contribution for campaign ${id}:`, err);
        }
      }

      // Safely parse campaign data with defaults
      const now = new Date();
      let deadlineTimestamp = 0;
      try {
        deadlineTimestamp = campaignData.deadline ?
          Number(campaignData.deadline.toString()) : 0;
      } catch (e) {
        console.warn(`⚠️ UTILS: Invalid deadline for campaign ${id}:`, e);
        deadlineTimestamp = 0;
      }

      const deadline = new Date(deadlineTimestamp * 1000);
      const hasEnded = deadlineTimestamp > 0 ? deadline < now : true;

      // Safely parse amounts with fallbacks
      let amountRaised = '0';
      let goal = '0';

      try {
        amountRaised = campaignData.amountRaised ?
          formatEther(campaignData.amountRaised.toString()) : '0';
      } catch (e) {
        console.warn(`⚠️ UTILS: Invalid amountRaised for campaign ${id}:`, e);
        amountRaised = '0';
      }

      try {
        goal = campaignData.goal ?
          formatEther(campaignData.goal.toString()) : '0';
      } catch (e) {
        console.warn(`⚠️ UTILS: Invalid goal for campaign ${id}:`, e);
        goal = '0';
      }

      const isSuccessful = parseFloat(amountRaised || '0') >= parseFloat(goal || '1');

      const processedCampaign = {
        id,
        creator: campaignData.creator,
        ...campaignData,
        goal,
        amountRaised,
        deadline: deadline * 1000, // Convert to milliseconds for consistency
        donators: donators.length,
        hasDonated,
        userContribution,
        progress: Math.min((parseFloat(amountRaised) / parseFloat(goal)) * 100, 100),
        hasEnded,
        isSuccessful,
        status: getStatusFromContract(campaignData.status),
        statusText: getStatusFromContract(campaignData.status).charAt(0).toUpperCase() + getStatusFromContract(campaignData.status).slice(1),
        timeRemaining: formatTimeRemaining(deadline * 1000),
        category: campaignData.category || 'General',
      };

      console.log(`✅ UTILS: Successfully processed campaign ${id}: ${processedCampaign.title} by ${processedCampaign.creator} (status: ${processedCampaign.status})`);
      return processedCampaign;
    } catch (error) {
      console.error(`❌ UTILS: Error processing campaign ${id}:`, error);
      // Return null for corrupted campaigns instead of throwing
      return null;
    }
  });

  const results = await Promise.all(batchPromises);
  const validCampaigns = results.filter(campaign => campaign !== null);

  console.log(`✅ UTILS: processBatch completed. ${validCampaigns.length} valid campaigns out of ${batch.length} requested`);
  return validCampaigns;
};

export const fetchAllCampaigns = async (contract, account, options = {}) => {
  if (!contract) {
    console.error('Contract not initialized in fetchAllCampaigns');
    return [];
  }

  const { batchSize = BATCH_SIZE, onProgress } = options;
  const cacheKey = `all_campaigns_${account || 'anon'}_${contract.getCampaignContributors && contract.getUserContribution ? 'with_donations' : 'no_donations'}`;
  const now = Date.now();
  
  // Check cache first
  const cached = campaignCache.get(cacheKey);
  if (cached && (now - cached.timestamp < CACHE_TTL)) {
    console.log('Returning campaigns from cache');
    return cached.data;
  }
  
  try {
    console.log('🔄 UTILS: fetchAllCampaigns starting...');
    console.log('🔄 UTILS: Contract has getAllCampaigns:', typeof contract.getAllCampaigns === 'function');

    // First try to use getAllCampaigns if available
    if (contract.getAllCampaigns) {
      console.log('✅ UTILS: Using getAllCampaigns method');
      const campaigns = await contract.getAllCampaigns();

      console.log('🔄 UTILS: getAllCampaigns returned:', campaigns);
      console.log('🔄 UTILS: getAllCampaigns type:', typeof campaigns);
      console.log('🔄 UTILS: getAllCampaigns length:', campaigns?.length);

      // Process the campaigns
      const processedCampaigns = await Promise.all(campaigns.map(async (campaign, index) => {
        try {
          // Process each campaign data
          const deadline = Number(campaign.deadline?.toString() || '0');

          // Check if user has donated to this campaign
          let hasDonated = false;
          let userContribution = '0';
          let donators = [];

          if (account && contract.getCampaignContributors && contract.getUserContribution) {
            try {
              // Get list of contributors
              const contributors = await contract.getCampaignContributors(index);
              donators = contributors || [];

              // Check if current user is a contributor
              hasDonated = contributors ? contributors.some(addr => addr.toLowerCase() === account.toLowerCase()) : false;

              // Get user's contribution amount
              if (hasDonated) {
                userContribution = await contract.getUserContribution(index, account);
                userContribution = formatEther(userContribution.toString());
              }
            } catch (error) {
              console.warn(`⚠️ UTILS: Error getting donation data for campaign ${index}:`, error);
              // Continue without donation data rather than failing
            }
          } else {
            console.warn(`⚠️ UTILS: Required contract methods not available for campaign ${index}`);
          }

          return {
            id: index,
            creator: campaign.creator,
            title: campaign.title || `Campaign #${index + 1}`,
            description: campaign.description || 'No description provided',
            category: campaign.category || 'General',
            goal: formatEther(campaign.fundingGoal?.toString() || '0'),
            amountRaised: formatEther(campaign.fundsRaised?.toString() || '0'),
            deadline: deadline * 1000, // Convert to milliseconds for consistency
            status: getStatusFromContract(campaign.status),
            contributorsCount: Number(campaign.contributorsCount?.toString() || '0'),
            verified: campaign.verified || false,
            hasDonated,
            userContribution,
            donators: donators.length
          };
        } catch (error) {
          console.error(`Error processing campaign ${index}:`, error);
          return null;
        }
      }));
      
      // Filter out any failed campaigns
      const validCampaigns = processedCampaigns.filter(c => c !== null);

      console.log(`✅ UTILS: Successfully processed ${validCampaigns.length} campaigns via getAllCampaigns`);

      // Update cache
      campaignCache.set(cacheKey, {
        data: validCampaigns,
        timestamp: now
      });
      
      return validCampaigns;
    }
    
    // Fallback to the original method if getAllCampaigns is not available
    console.log('❌ UTILS: getAllCampaigns not available, falling back to batch processing');

    // Try to get total campaigns count with error handling
    let total = 0;
    try {
      const totalCampaigns = await contract.totalCampaigns?.();
      console.log('🔄 UTILS: totalCampaigns result:', totalCampaigns);
      console.log('🔄 UTILS: totalCampaigns type:', typeof totalCampaigns);

      if (totalCampaigns !== undefined && totalCampaigns !== null) {
        total = typeof totalCampaigns === 'object' ?
          totalCampaigns.toNumber() :
          parseInt(totalCampaigns, 10);
        console.log(`✅ UTILS: Total campaigns: ${total}`);
      } else {
        console.log('❌ UTILS: totalCampaigns returned undefined or null');
      }
    } catch (error) {
      console.warn('❌ UTILS: Error getting total campaigns:', error);
    }

    console.log(`🔄 UTILS: Final total campaigns count: ${total}`);
    if (total === 0) {
      console.log('❌ UTILS: No campaigns found on blockchain');
      return [];
    }

    const allCampaigns = [];

    // Process in small batches with error handling
    for (let i = 0; i < total; i += batchSize) {
      const batchEnd = Math.min(i + batchSize, total);
      console.log(`🔄 UTILS: Processing batch ${i} to ${batchEnd-1}`);

      try {
        const batchIds = Array.from(
          { length: batchEnd - i },
          (_, idx) => i + idx
        );

        console.log(`🔄 UTILS: Fetching campaigns with IDs:`, batchIds);
        const batchCampaigns = await processBatch(contract, batchIds, account);
        console.log(`✅ UTILS: Batch ${i}-${batchEnd-1} returned ${batchCampaigns.length} campaigns`);

        allCampaigns.push(...batchCampaigns);

        if (onProgress) {
          onProgress({
            loaded: allCampaigns.length,
            total,
            percent: Math.round((allCampaigns.length / total) * 100)
          });
        }
      } catch (batchError) {
        console.error(`❌ UTILS: Error processing batch ${i}-${batchEnd-1}:`, batchError);
        // Continue with next batch even if one fails
        continue;
      }
    }

    console.log(`✅ UTILS: Successfully fetched ${allCampaigns.length} out of ${total} campaigns`);

    // Only cache if we got some results
    if (allCampaigns.length > 0) {
      campaignCache.set(cacheKey, {
        data: allCampaigns,
        timestamp: now
      });
    }

    return allCampaigns;
  } catch (error) {
    console.error('❌ UTILS: Fatal error in fetchAllCampaigns:', error);
    return [];
  }
};

// Helper function to convert contract status enum to string
const getStatusFromContract = (status) => {
  const statusNum = Number(status?.toString() || 0);
  switch (statusNum) {
    case 0: return 'active';
    case 1: return 'successful';
    case 2: return 'failed';
    case 3: return 'ended';
    default: return 'ended';
  }
};

export const fetchCampaignById = async (contract, campaignId, account) => {
  const cacheKey = `campaign_${campaignId}_${account || 'anon'}`;
  const now = Date.now();
  
  // Check cache first
  const cached = campaignCache.get(cacheKey);
  if (cached && (now - cached.timestamp < CACHE_TTL)) {
    return cached.data;
  }
  
  try {
    // Fetch campaign data and contributors in parallel
    const [campaignData, contributors] = await Promise.all([
      contract.campaigns(campaignId),
      contract.getCampaignContributors(campaignId)
    ]);

    const hasDonated = account ? contributors.some(addr => addr.toLowerCase() === account.toLowerCase()) : false;
    const userContribution = hasDonated && account
      ? formatEther((await contract.getUserContribution(campaignId, account)).toString())
      : '0';
    
    const now = new Date();
    const deadline = new Date(Number(campaignData.deadline) * 1000);
    const amountRaised = formatEther(campaignData.amountRaised.toString());
    const goal = formatEther(campaignData.goal.toString());
    const hasEnded = deadline < now;
    const isSuccessful = parseFloat(amountRaised) >= parseFloat(goal);
    
    const campaign = {
      id: campaignId,
      ...campaignData,
      goal,
      amountRaised,
      deadline: Number(campaignData.deadline) * 1000, // Convert to milliseconds
      donators: contributors.length,
      contributors: contributors,
      totalDonations: contributors.length,
      hasDonated,
      userContribution,
      progress: Math.min((parseFloat(amountRaised) / parseFloat(goal)) * 100, 100),
      hasEnded,
      isSuccessful,
      status: getStatusFromContract(campaignData.status),
      statusText: getStatusFromContract(campaignData.status).charAt(0).toUpperCase() + getStatusFromContract(campaignData.status).slice(1),
      timeRemaining: formatTimeRemaining(Number(campaignData.deadline) * 1000),
      category: campaignData.category || 'General',
    };
    
    // Cache the result
    campaignCache.set(cacheKey, {
      data: campaign,
      timestamp: now
    });
    
    return campaign;
  } catch (error) {
    console.error(`Error fetching campaign ${campaignId}:`, error);
    throw error;
  }
};
