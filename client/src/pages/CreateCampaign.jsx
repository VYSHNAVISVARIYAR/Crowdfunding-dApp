import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Info } from 'lucide-react'
import { ethers } from 'ethers'
import { useWeb3 } from '../context/Web3Context'
import toast from 'react-hot-toast'
import { handleTxError, waitForTransaction } from '../utils/helpers'

const CreateCampaign = () => {
  const navigate = useNavigate()
  const { crowdfundingContract, account } = useWeb3()
  const [creating, setCreating] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Technology',
    fundingGoal: '',
    durationInDays: '30',
  })

  const categories = [
    'Technology',
    'Art',
    'Music',
    'Gaming',
    'Education',
    'Health',
    'Fashion',
    'Food',
    'Film',
    'Other',
  ]

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!account) {
      toast.error('Please connect your wallet first')
      return
    }

    if (!formData.title || !formData.description || !formData.fundingGoal) {
      toast.error('Please fill in all required fields')
      return
    }

    const fundingGoal = Number(formData.fundingGoal)
    if (isNaN(fundingGoal) || fundingGoal <= 0) {
      toast.error('Funding goal must be a number greater than 0')
      return
    }

    const durationInDays = Number(formData.durationInDays)
    if (isNaN(durationInDays) || durationInDays <= 0) {
      toast.error('Duration must be a number greater than 0')
      return
    }

    setCreating(true)
    const toastId = toast.loading('Preparing transaction...')
    
    try {
      // Convert values to the correct format
      const fundingGoalWei = ethers.parseEther(formData.fundingGoal)
      const deadline = Math.floor(Date.now() / 1000) + (durationInDays * 24 * 60 * 60)
      
      // Get gas estimate
      const gasEstimate = await crowdfundingContract.createCampaign.estimateGas(
        formData.title,
        formData.description,
        '',
        formData.category,
        fundingGoalWei,
        BigInt(deadline)
      )

      // Add 20% buffer to the gas estimate
      const gasLimit = (gasEstimate * 120n) / 100n
      
      toast.loading('Please confirm the transaction in MetaMask...', { id: toastId })

        // Send the transaction with the gas limit
        const tx = await crowdfundingContract.createCampaign(
          formData.title,
          formData.description,
          '',
          formData.category,
          fundingGoalWei,
          BigInt(deadline),
          { gasLimit }
        )

        toast.loading('Transaction submitted. Waiting for confirmation...', { id: toastId })

        // Wait for transaction to be mined
        const receipt = await tx.wait()

        if (receipt.status === 1) {
          toast.success(`✅ Campaign created successfully! Transaction: ${tx.hash.slice(0, 10)}...${tx.hash.slice(-8)}`, {
            id: toastId,
            duration: 6000
          });
          console.log('Campaign created successfully:', {
            hash: tx.hash,
            gasUsed: receipt.gasUsed.toString(),
            blockNumber: receipt.blockNumber
          });

          // Reset form
          setFormData({
            title: '',
            description: '',
            category: 'Technology',
            fundingGoal: '',
            durationInDays: '30',
          });

          // Dispatch events to refresh other components
          window.dispatchEvent(new Event('campaigns-updated'));
          navigate('/campaigns');
        } else {
          throw new Error('Transaction failed')
        }
    } catch (error) {
      console.error('Error creating campaign:', error)
      toast.error(handleTxError(error), { id: toastId })
    } finally {
      setCreating(false)
    }
  }

  if (!account) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Create a Campaign</h2>
        <p className="text-gray-600">Please connect your wallet to create a campaign</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create a Campaign</h1>
        <p className="text-gray-600 mb-8">
          Launch your crowdfunding campaign and start raising funds for your project. Be clear, compelling, and transparent about your goals.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Campaign Title */}
        <div className="card">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Campaign Title *
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Help Build a Community Garden in Our Neighborhood"
            className="input-field"
            required
            maxLength={100}
          />
          <p className="text-xs text-gray-500 mt-1">
            {formData.title.length}/100 characters • Choose a clear, compelling title that describes your project
          </p>
        </div>

        {/* Description */}
        <div className="card">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Project Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe your project in detail:

• What are you trying to accomplish?
• Why is this project important?
• How will the funds be used?
• What makes your project unique?
• Include any relevant background or context"
            className="input-field min-h-[200px] resize-y"
            required
            maxLength={2000}
          />
          <p className="text-xs text-gray-500 mt-1">
            {formData.description.length}/2000 characters • Be specific and transparent about your goals and fund usage
          </p>
        </div>

        {/* Category */}
        <div className="card">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Category *
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="input-field"
            required
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Funding Goal and Duration */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Funding Goal (ETH) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              name="fundingGoal"
              value={formData.fundingGoal}
              onChange={handleChange}
              placeholder="5.0"
              className="input-field"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Minimum 0.01 ETH • Be realistic - set a goal you can achieve with community support
            </p>
          </div>

          <div className="card">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Campaign Duration (Days) *
            </label>
            <input
              type="number"
              min="1"
              max="365"
              name="durationInDays"
              value={formData.durationInDays}
              onChange={handleChange}
              placeholder="30"
              className="input-field"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              1-365 days • Longer campaigns give more time but may lose momentum. 30-60 days is usually ideal.
            </p>
          </div>
        </div>

        {/* Info Box */}
        <div className="card bg-blue-50 border-2 border-blue-200">
          <div className="flex items-start space-x-3">
            <Info size={20} className="text-blue-600 mt-1 flex-shrink-0" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold mb-2">Campaign Success Tips:</p>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>Be transparent:</strong> Clearly explain how funds will be used</li>
                <li><strong>Set realistic goals:</strong> Start with achievable targets</li>
                <li><strong>Build trust:</strong> Share your background and credentials</li>
                <li><strong>Engage supporters:</strong> Keep backers updated on progress</li>
                <li><strong>Platform fee:</strong> 2% will be deducted when you withdraw funds</li>
                <li><strong>Reward tokens:</strong> Contributors receive CFRT tokens proportional to their donation</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex space-x-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary flex-1"
            disabled={creating}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary flex-1"
            disabled={creating}
          >
            {creating ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Creating Campaign...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-2">
                <Plus size={20} />
                <span>Launch Campaign</span>
              </div>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateCampaign
