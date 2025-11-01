import { useState, useEffect } from 'react';
import { useWeb3 } from '../../context/Web3Context';
import { Shield, AlertTriangle, Power, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const ContractControls = ({ isPaused, onPauseToggle }) => {
  const { crowdfundingContract } = useWeb3();
  const [loading, setLoading] = useState(false);
  const [adminAddress, setAdminAddress] = useState('');
  const [newAdmin, setNewAdmin] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  useEffect(() => {
    const loadAdminAddress = async () => {
      try {
        const owner = await crowdfundingContract.owner();
        setAdminAddress(owner);
      } catch (error) {
        console.error('Error loading admin address:', error);
      }
    };

    if (crowdfundingContract) {
      loadAdminAddress();
    }
  }, [crowdfundingContract]);

  const handleTogglePause = async () => {
    if (!crowdfundingContract) return;

    try {
      setLoading(true);
      const tx = isPaused 
        ? await crowdfundingContract.unpause()
        : await crowdfundingContract.pause();
      
      await tx.wait();
      toast.success(`Contract ${isPaused ? 'unpaused' : 'paused'} successfully`);
      onPauseToggle();
    } catch (error) {
      console.error(`Error ${isPaused ? 'unpausing' : 'pausing'} contract:`, error);
      toast.error(`Failed to ${isPaused ? 'unpause' : 'pause'} contract`);
    } finally {
      setLoading(false);
    }
  };

  const handleTransferOwnership = async (e) => {
    e.preventDefault();
    if (!newAdmin || !ethers.utils.isAddress(newAdmin)) {
      toast.error('Please enter a valid Ethereum address');
      return;
    }

    try {
      setIsTransferring(true);
      const tx = await crowdfundingContract.transferOwnership(newAdmin);
      await tx.wait();
      toast.success('Ownership transferred successfully');
      setAdminAddress(newAdmin);
      setNewAdmin('');
    } catch (error) {
      console.error('Error transferring ownership:', error);
      toast.error('Failed to transfer ownership');
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Contract Status Card */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg leading-6 font-medium text-gray-900">Contract Status</h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              {isPaused 
                ? 'The contract is currently paused. Some functionality is disabled.'
                : 'The contract is currently active and fully operational.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={loading}
            className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white ${
              isPaused 
                ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
            } focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Power className={`-ml-1 mr-2 h-5 w-5 ${loading ? 'animate-pulse' : ''}`} />
            {loading 
              ? 'Processing...' 
              : isPaused 
                ? 'Unpause Contract' 
                : 'Pause Contract'}
          </button>
        </div>
        
        {isPaused && (
          <div className="border-t border-gray-200 px-4 py-4 bg-yellow-50">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Contract Paused
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    While the contract is paused, users cannot create new campaigns or make contributions.
                    Existing campaigns will remain visible but cannot receive new contributions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Admin Information */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Admin Information</h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Manage contract ownership and administrative controls
          </p>
        </div>
        <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
          <dl className="sm:divide-y sm:divide-gray-200">
            <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Current Admin</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2 font-mono">
                {adminAddress || 'Loading...'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Transfer Ownership */}
      <div className="bg-white shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Transfer Ownership</h3>
          <div className="mt-2 max-w-xl text-sm text-gray-500">
            <p>Transfer ownership of the contract to another address. This action cannot be undone.</p>
          </div>
          <form className="mt-5 sm:flex sm:items-center" onSubmit={handleTransferOwnership}>
            <div className="w-full sm:max-w-xs">
              <label htmlFor="new-admin" className="sr-only">
                New admin address
              </label>
              <input
                type="text"
                name="new-admin"
                id="new-admin"
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                placeholder="0x..."
                value={newAdmin}
                onChange={(e) => setNewAdmin(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={!newAdmin || isTransferring}
              className="mt-3 w-full inline-flex items-center justify-center px-4 py-2 border border-transparent shadow-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isTransferring ? 'Transferring...' : 'Transfer'}
            </button>
          </form>
        </div>
      </div>

      {/* Emergency Notice */}
      <div className="bg-red-50 border-l-4 border-red-400 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <Shield className="h-5 w-5 text-red-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">
              Emergency Controls
            </h3>
            <div className="mt-2 text-sm text-red-700">
              <p>
                These controls have significant impact on the platform. Use with extreme caution.
              </p>
              <ul className="list-disc pl-5 space-y-1 mt-2">
                <li>Pausing the contract will disable all write functions</li>
                <li>Transferring ownership will give full control to the new address</li>
                <li>These actions are irreversible from the interface</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractControls;
