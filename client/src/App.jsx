import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { Web3Provider } from './context/Web3Context.jsx'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
import Home from './pages/Home'
import CampaignDetail from './pages/CampaignDetail'
import CreateCampaign from './pages/CreateCampaign'
import AdminPanel from './pages/AdminPanel'
import MyProjects from './pages/MyProjects'
import Explore from './pages/Explore'
import DashboardNew from './pages/DashboardNew'

// Layout component that includes the Navbar and other shared UI
const AppLayout = () => (
  <div className="min-h-screen bg-gray-50">
    <Navbar />
    <main className="pb-12">
      <Outlet />
    </main>
    <Toaster position="top-right" />
  </div>
)

const router = createBrowserRouter([
  {
    element: (
      <Web3Provider>
        <AppLayout />
      </Web3Provider>
    ),
    children: [
      {
        path: "/",
        element: <Landing />
      },
      {
        path: "/campaigns",
        element: <DashboardNew /> // Enhanced dashboard with user filtering
      },
      {
        path: "/home",
        element: <Home /> // Keep old dashboard as fallback
      },
      {
        path: "/explore",
        element: <Explore />
      },
      {
        path: "/campaign/:id",
        element: <CampaignDetail />
      },
      {
        path: "/create",
        element: <CreateCampaign />
      },
      {
        path: "/create-campaign",
        element: <CreateCampaign />
      },
      {
        path: "/admin",
        element: <AdminPanel />
      },
      {
        path: "/my-projects",
        element: <MyProjects />
      },
      {
        path: "*",
        element: (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
            <p className="text-xl text-gray-600 mb-8">Page not found</p>
            <a href="/" className="text-primary-600 hover:underline">
              Go back home
            </a>
          </div>
        )
      }
    ]
  }
], {
  future: {
    v7_startTransition: true,
    v7_relativeSplatPath: true
  }
})

function App() {
  return (
    <RouterProvider router={router} />
  )
}

export default App