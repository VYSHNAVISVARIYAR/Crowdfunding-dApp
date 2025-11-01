import { ethers } from 'ethers'

/**
 * Format ETH amount
 */
export const formatEther = (value) => {
  try {
    return ethers.formatEther(value)
  } catch {
    return '0'
  }
}

/**
 * Parse ETH amount
 */
export const parseEther = (value) => {
  try {
    return ethers.parseEther(value.toString())
  } catch {
    return ethers.parseEther('0')
  }
}

/**
 * Shorten address
 */
export const shortenAddress = (address) => {
  if (!address) return ''
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

/**
 * Calculate progress percentage
 */
export const calculateProgress = (raised, goal) => {
  if (!goal || goal === 0) return 0
  const progress = (Number(raised) / Number(goal)) * 100
  return Math.min(progress, 100)
}

/**
 * Format campaign status
 */
export const formatStatus = (status) => {
  const statuses = ['Active', 'Successful', 'Failed', 'Ended']
  return statuses[status] || 'Unknown'
}

/**
 * Get status badge color
 */
export const getStatusColor = (status) => {
  const colors = {
    0: 'badge-info',      // Active
    1: 'badge-success',   // Successful
    2: 'badge-danger',    // Failed
    3: 'badge-warning',   // Ended
  }
  return colors[status] || 'badge-info'
}

/**
 * Check if a date is in the past
 */
export const isPast = (date) => {
  return date < new Date();
};

/**
 * Format distance to now (simplified implementation)
 */
export const formatDistanceToNow = (date, options = {}) => {
  const now = new Date();
  const diffMs = date - now;

  if (diffMs <= 0) {
    return 'Ended';
  }

  const diffSeconds = Math.floor(Math.abs(diffMs) / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ${options.addSuffix ? 'left' : ''}`.trim();
  } else if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ${options.addSuffix ? 'left' : ''}`.trim();
  } else if (diffMinutes > 0) {
    return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ${options.addSuffix ? 'left' : ''}`.trim();
  } else {
    return `Less than a minute ${options.addSuffix ? 'left' : ''}`.trim();
  }
};
export const formatTimeRemaining = (deadline) => {
  try {
    if (!deadline) return 'No deadline set';

    // Handle BigNumber objects from ethers
    let timestamp;
    if (deadline?._isBigNumber) {
      timestamp = deadline.toNumber();
    } else if (typeof deadline === 'object' && deadline?.toString) {
      // Handle other BigNumber-like objects
      timestamp = Number(deadline.toString());
    } else {
      timestamp = Number(deadline);
    }

    // Convert to milliseconds - check if already in milliseconds
    // Timestamps in milliseconds are > 1e12, blockchain timestamps are usually < 1e12
    const timestampMs = timestamp < 1e12 ? timestamp * 1000 : timestamp;
    const deadlineDate = new Date(timestampMs);

    // Validate the date object
    if (isNaN(deadlineDate.getTime())) {
      return 'Invalid date';
    }

    if (isPast(deadlineDate)) {
      return 'Ended';
    }

    return formatDistanceToNow(deadlineDate, { addSuffix: true });
  } catch (error) {
    return 'Invalid date';
  }
}

/**
 * Format timestamp
 */
export const formatDate = (timestamp) => {
  try {
    if (!timestamp) return 'Invalid date';

    // Handle BigNumber objects from ethers
    let ts;
    if (timestamp?._isBigNumber) {
      ts = timestamp.toNumber();
    } else if (typeof timestamp === 'object' && timestamp?.toString) {
      // Handle other BigNumber-like objects
      ts = Number(timestamp.toString());
    } else {
      ts = Number(timestamp);
    }

    // Validate timestamp
    if (isNaN(ts) || ts <= 0) {
      return 'Invalid date';
    }

    // Convert to milliseconds - check if already in milliseconds
    const timestampMs = ts < 1e12 ? ts * 1000 : ts;
    const date = new Date(timestampMs);

    // Validate the date object
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }

    return date.toLocaleDateString();
  } catch (error) {
    console.error('Error in formatDate:', error, { timestamp });
    return 'Invalid date';
  }
}

/**
 * Calculate reward tokens
 */
export const calculateRewardTokens = (ethAmount) => {
  // 1 token per 0.001 ETH
  return (Number(ethAmount) * 1000).toFixed(2)
}

/**
 * Handle transaction error
 */
export const handleTxError = (error) => {
  console.error('Transaction error:', error)

  // Handle MetaMask errors
  if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
    return 'Transaction was rejected by user'
  }

  // Handle insufficient funds
  if (error.code === -32603 || error.message?.includes('insufficient funds')) {
    return 'Insufficient funds for gas. Please add ETH to your wallet.'
  }

  // Handle gas estimation errors
  if (error.code === 'UNPREDICTABLE_GAS_LIMIT' || error.message?.includes('gas required exceeds allowance')) {
    return 'Gas estimation failed. The transaction is likely to fail or requires manual gas limit.'
  }

  // Handle network errors
  if (error.code === 'NETWORK_ERROR' || error.message?.includes('network error')) {
    return 'Network error. Please check your internet connection and try again.'
  }

  // Handle specific contract errors
  if (error.reason) {
    // Clean up the error reason
    let reason = error.reason;
    // Remove 'execution reverted: ' prefix if present
    reason = reason.replace('execution reverted: ', '');
    // Remove quotes if present
    reason = reason.replace(/["']/g, '');
    return reason.charAt(0).toUpperCase() + reason.slice(1);
  }

  // Handle common error patterns
  if (error.message) {
    // User rejected request
    if (error.message.includes('user rejected transaction') ||
        error.message.includes('User denied transaction')) {
      return 'Transaction was rejected';
    }

    // Network switch errors
    if (error.message.includes('underlying network changed')) {
      return 'Network was changed. Please try the transaction again.';
    }

    // Return a cleaner version of the error message
    return error.message
      .replace('Error: ', '')
      .replace('MetaMask Tx Signature: ', '')
      .replace(/\[.*?\]/g, '') // Remove anything in square brackets
      .trim();
  }

  // Default error message
  return 'Transaction failed. Please check your wallet and try again.';
}

/**
 * Wait for transaction confirmation
 */
export const waitForTransaction = async (tx, confirmations = 1) => {
  try {
    const receipt = await tx.wait(confirmations)
    return receipt
  } catch (error) {
    throw new Error(handleTxError(error))
  }
}

/**
 * Copy to clipboard with fallback
 */
export const copyToClipboard = async (text) => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for browsers that don't support the Clipboard API
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        return true;
      } catch (err) {
        console.error('Failed to copy text to clipboard', err);
        return false;
      } finally {
        document.body.removeChild(textArea);
      }
    }
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    return false;
  }
};

/**
 * Format large numbers
 */
export const formatNumber = (num) => {
  return new Intl.NumberFormat().format(num)
}
