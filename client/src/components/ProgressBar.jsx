import { calculateProgress, formatEther } from '../utils/helpers'

const ProgressBar = ({ raised, goal, showLabel = true }) => {
  const progress = calculateProgress(raised, goal)

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between text-sm mb-2">
          <span className="font-semibold text-gray-700">
            {formatEther(raised)} ETH raised
          </span>
          <span className="text-gray-600">Goal: {formatEther(goal)} ETH</span>
        </div>
      )}
      <div className="relative">
        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
          <div
            className="bg-gradient-to-r from-primary-500 to-primary-600 h-4 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
            style={{ width: `${Math.min(progress, 100)}%` }}
          >
            {progress > 15 && (
              <span className="text-xs font-bold text-white">
                {progress.toFixed(1)}%
              </span>
            )}
          </div>
        </div>
        {progress <= 15 && (
          <div className="absolute top-0 left-2 h-4 flex items-center">
            <span className="text-xs font-bold text-gray-700">
              {progress.toFixed(1)}%
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProgressBar
