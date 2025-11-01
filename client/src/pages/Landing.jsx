import { useWeb3 } from '../context/Web3Context'
import { Wallet } from 'lucide-react'

const Landing = () => {
  const { account, connectWallet, loading } = useWeb3()

  const handleConnectWallet = async () => {
    await connectWallet()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 flex items-center justify-center">
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Logo */}
        <div className="mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">CF</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">CrowdFund</h1>
          <p className="text-gray-600 mt-2">Decentralized Crowdfunding Platform</p>
        </div>

        {/* Wallet Connection */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          {account ? (
            <div className="space-y-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <div className="w-6 h-6 bg-green-500 rounded-full"></div>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Wallet Connected</h2>
              <p className="text-gray-600">
                Connected to: <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{account.slice(0, 6)}...{account.slice(-4)}</span>
              </p>
              <p className="text-sm text-gray-500">Redirecting to dashboard...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                <Wallet className="w-6 h-6 text-gray-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Connect Your Wallet</h2>
              <p className="text-gray-600">Connect your wallet to start using the platform</p>
              <button
                onClick={handleConnectWallet}
                disabled={loading}
                className="w-full bg-gradient-to-r from-primary-600 to-purple-600 text-white px-6 py-3 rounded-lg font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? 'Connecting...' : 'Connect Wallet'}
              </button>
              <p className="text-xs text-gray-500 mt-4">
                Make sure to switch to Sepolia testnet
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Landing
