DATABASE & USER INTERFACE DESIGN

Overview
The Chainfund: Blockchain-Based Crowdfunding dApp is a full-stack web3 application built using Node.js/Express (backend) and React.js (frontend), with PostgreSQL as the primary database. Users can create crowdfunding campaigns, browse and donate to projects using cryptocurrency, track campaign progress in real-time, and manage their blockchain transactions. The database is designed to store user profiles, campaign data, donation records, and blockchain transaction logs efficiently.

1. Database Design

1.1 Database Type:

·       PostgreSQL (Relational) accessed via Sequelize ORM.

1.2 Key Tables & Schema Design

Table
Fields
Description
users
user_id, wallet_address, email, username, created_at, updated_at
Stores user authentication and profile details with blockchain wallet integration.
campaigns
campaign_id, contract_address, creator_id, title, description, goal_amount, current_amount, start_date, end_date, status, image_path, created_at, updated_at
Stores crowdfunding campaign details with blockchain smart contract integration.
donations
donation_id, campaign_id, donor_id, amount, transaction_hash, reward_tokens, donation_date, created_at, updated_at
Stores donation records with blockchain transaction details and reward token distribution.
user_campaigns
id, user_id, campaign_id, is_favorite, created_at, updated_at
Stores user-specific campaign tracking and favorites.

1.3 Relationships

One-to-Many
·       A single user can create multiple campaigns.
·       A single user can make multiple donations to different campaigns.
·       A single campaign can receive multiple donations from different users.

Many-to-One
·       Multiple donations may refer to the same campaign.
·       Multiple user_campaigns entries may refer to the same user or campaign.

One-to-One
·       Each campaign record corresponds to one smart contract address.
·       Each donation record corresponds to one blockchain transaction hash.

2. User Interface (UI) Design

2.1 Frontend Technology
·       React.js used for building a modular, responsive, and component-based Web3 interface.
·       React Router DOM for navigation, with BrowserRouter, Routes, and Route defined in App.jsx.
·       Tailwind CSS used exclusively for styling, configured via tailwind.config.js and postcss.config.js.
·       Axios handles API communication with the Express backend using get, post, put, patch, and delete methods.
·       Web3 integration using ethers.js library for blockchain interactions and wallet connections.
·       Context API manages global state for user authentication, campaign data, and donation tracking.
·       Dynamic Component Rendering: Campaigns are displayed in card-based UI components with options like "Donate" and "Add to Favorites".

2.2 Navigation Flow

User Flow:
1.     Wallet Connection:
o   Users connect their Web3 wallet (MetaMask) for authentication.
o   Wallet-based routing directs users to personalized dashboards.
2.     Home / Explore Page:
o   Users can browse active crowdfunding campaigns.
o   Search and filter campaigns by category, funding status, or creator.
3.     Campaign Display:
o   Campaign cards show project details, funding progress, and time remaining.
o   Each campaign includes description, goal amount, and "Donate" option.
4.     Campaign Creation:
o   Users can create new crowdfunding campaigns with goals and deadlines.
o   Smart contract deployment and campaign verification process.
5.     Donation Process:
o   Users can donate cryptocurrency to selected campaigns.
o   Real-time transaction processing with blockchain confirmation.
6.     Dashboard Management:
o   Campaign creators can track their project progress and analytics.
o   Donors can view their donation history and earned reward tokens.
7.     Campaign Details:
o   Detailed view shows campaign progress, recent donations, and updates.
o   Interactive progress bar and funding statistics.
8.     Wallet Disconnect:
o   Secure disconnect clears session and redirects to the home page.

2.3 UI Components

1.     Home / Explore Page
o   Displays active campaigns with search and filtering capabilities.
o   Shows campaign cards with progress indicators and category tags.
o   Dynamic filtering by status (active, successful, ending soon), category, or amount raised.
2.     Campaign Card Component
o   Each card represents one crowdfunding campaign.
o   Includes interactive buttons: "Donate" and "Add to Favorites".
o   Clicking "Donate" triggers Web3 transaction modal with amount selection.
3.     Campaign Creation Page
o   Multi-step form for campaign details (title, description, goal, duration).
o   Image upload and smart contract deployment interface.
o   Preview and validation before blockchain submission.
4.     Donation Modal Component
o   Allows users to specify donation amount in cryptocurrency.
o   Displays gas fees and reward token calculations.
o   Real-time transaction status and blockchain confirmation.
5.     Dashboard Page
o   Overview of user's created campaigns and donation history.
o   Analytics charts showing funding progress and trends.
o   Recent activity feed and notification system.
6.     Campaign Detail Page
o   Comprehensive campaign view with progress tracking.
o   Recent donations list and donor leaderboard.
o   Updates section for creator communications.
7.     User Profile & Wallet Pages
o   Wallet connection status and balance display.
o   Transaction history and reward token balance.
o   Personal campaign management for creators.
8.     Navigation & Layout Components
o   Header/Navbar: Logo, wallet connection, search, dashboard links.
o   Sidebar / Filters: Campaign categories, status filters, sorting options.
o   Footer: About, documentation, and blockchain network status.

Name and Signature of the Guide: Dr. RAKHI VENUGOPAL
