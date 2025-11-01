import { Link } from 'react-router-dom'
import { Home, Plus, LayoutDashboard, Shield, User, Wallet, ChevronDown, LogOut, Search, Award } from 'lucide-react'
import { useWeb3 } from '../context/Web3Context'
import { shortenAddress } from '../utils/helpers'
import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { formatEther } from '../utils/helpers'

const Navbar = () => {
  const { account, isOwner, loading, connectWallet, disconnectWallet, rewardTokenContract } = useWeb3()
  const [isConnecting, setIsConnecting] = useState(false)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  const [tokenBalance, setTokenBalance] = useState('0')
  const [balanceLoading, setBalanceLoading] = useState(false)
  const dropdownRef = useRef(null)

  // Load token balance
  useEffect(() => {
    const loadTokenBalance = async () => {
      if (!rewardTokenContract || !account) {
        setTokenBalance('0')
        return
      }

      try {
        setBalanceLoading(true)
        const balance = await rewardTokenContract.balanceOf(account)
        setTokenBalance(formatEther(balance.toString()))
      } catch (error) {
        console.error('Error loading token balance in navbar:', error)
        setTokenBalance('0')
      } finally {
        setBalanceLoading(false)
      }
    }

    loadTokenBalance()

    // Refresh balance every 30 seconds
    const interval = setInterval(loadTokenBalance, 30000)

    return () => clearInterval(interval)
  }, [rewardTokenContract, account])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [])

  const handleConnectWallet = async () => {
    try {
      setIsConnecting(true)
      await connectWallet()
    } catch (error) {
      console.error('Error connecting wallet:', error)
    } finally {
      setIsConnecting(false)
    }
  }

  const handleDisconnect = () => {
    disconnectWallet()
  }

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">CF</span>
            </div>
            <span className="text-xl font-bold text-gray-800">CrowdFund</span>
          </Link>

          {/* Navigation Links - Only show when connected */}
          {account && (
            <div className="hidden md:flex items-center space-x-8">
              <Link
                to="/campaigns"
                className="flex items-center space-x-1 text-gray-700 hover:text-primary-600 transition-colors"
              >
                <LayoutDashboard size={20} />
                <span>Dashboard</span>
              </Link>
              <Link
                to="/my-projects"
                className="flex items-center space-x-1 text-gray-700 hover:text-primary-600 transition-colors"
              >
                <User size={20} />
                <span>Explore Projects</span>
              </Link>
              <Link
                to="/create"
                className="flex items-center space-x-1 text-gray-700 hover:text-primary-600 transition-colors"
              >
                <Plus size={20} />
                <span>Create</span>
              </Link>
              {isOwner && (
                <Link
                  to="/admin"
                  className="flex items-center space-x-1 text-gray-700 hover:text-primary-600 transition-colors"
                >
                  <Shield size={20} />
                  <span>Admin</span>
                </Link>
              )}
            </div>
          )}

          {/* Wallet Connection */}
          <div className="relative">
            {account ? (
              <div className="relative">
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center space-x-2 bg-gray-50 hover:bg-gray-100 px-4 py-2 rounded-lg transition-colors border border-gray-200"
                >
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <User size={18} className="text-gray-600" />
                  <span className="text-sm font-medium text-gray-700">
                    {shortenAddress(account)}
                  </span>
                  <ChevronDown 
                    size={16} 
                    className={`text-gray-500 transition-transform duration-200 ${isDropdownOpen ? 'transform rotate-180' : ''}`} 
                  />
                </button>
                
                {/* Dropdown Menu */}
                {isDropdownOpen && (
                  <div 
                    ref={dropdownRef}
                    className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-200"
                  >
                    <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                      <p className="font-medium text-gray-900">Connected Wallet</p>
                      <p className="text-xs text-gray-500 truncate mt-1">{account}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <Award size={16} className="text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">
                          {balanceLoading ? '...' : `${tokenBalance} CFRT`}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        console.log('Disconnect button clicked');
                        setIsDisconnecting(true);

                        disconnectWallet();
                        setIsDropdownOpen(false);

                        // Clear any local storage or cached data
                        localStorage.removeItem('walletConnected');
                        sessionStorage.clear();

                        // Small delay to show disconnecting state
                        setTimeout(() => {
                          setIsDisconnecting(false);
                        }, 500);

                        // Show a toast to inform user about manual disconnect
                        toast.success('Wallet disconnected! For complete disconnect, please also disconnect from MetaMask extension if needed.', {
                          duration: 6000,
                        });
                      }}
                      disabled={isDisconnecting}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <LogOut size={16} />
                      <span>{isDisconnecting ? 'Disconnecting...' : 'Disconnect'}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={handleConnectWallet}
                disabled={isConnecting || loading}
                className="flex items-center space-x-2 bg-gradient-to-r from-primary-600 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <Wallet size={18} />
                <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
