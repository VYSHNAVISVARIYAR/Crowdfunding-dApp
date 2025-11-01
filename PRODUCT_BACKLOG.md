# Chainfund: Blockchain-Based Crowdfunding dApp - Product Backlog

## PRODUCT BACKLOG
In today's digital economy, accessing funding for innovative projects remains challenging due to centralized platforms with high fees, lack of transparency, and geographical limitations. The project "Chainfund: Blockchain-Based Crowdfunding dApp" addresses this gap by leveraging blockchain technology and Web3 integration to create a decentralized, transparent, and efficient crowdfunding platform where creators can launch campaigns and donors can contribute directly through cryptocurrency.

System Study Overview
The "Chainfund: Blockchain-Based Crowdfunding dApp" system revolutionizes crowdfunding by integrating blockchain technology with modern web development. The project has two key components:
1. **Smart Contract Infrastructure** – Uses Solidity smart contracts (Crowdfunding.sol, RewardToken.sol) to manage campaigns, donations, and reward distribution on the Ethereum blockchain.
2. **Web3 Integration Module** – Built using React frontend with ethers.js integration, Node.js/Express backend, and PostgreSQL database to provide seamless interaction between users and blockchain operations.
The system integrates a React-based frontend, Express.js backend, and Hardhat development environment, ensuring smooth blockchain interactions and a unified user experience. The database stores user profiles, campaign data, donation records, and blockchain transaction logs.

Key Findings
1. User Requirements
Users need a transparent crowdfunding platform that eliminates intermediaries while providing real-time campaign tracking and secure cryptocurrency donations. The system should enable natural campaign creation with funding goals and deadlines, return coordinated campaign management (creation, tracking, donations, analytics) along with blockchain-based reward token distribution and comprehensive dashboard analytics.

2. Current Limitations
Most existing crowdfunding platforms rely on centralized systems, leading to high fees (5-10%), lack of transparency in fund allocation, and geographical restrictions on participation. These systems lack real-time blockchain verification, automated reward distribution, and direct cryptocurrency integration, which limits accessibility and trust in the crowdfunding process.

3. Opportunities
By leveraging blockchain technology and Web3 integration, the system can provide immutable transaction records and automated smart contract execution. The integration of reward tokens incentivizes donations while real-time analytics help creators optimize their campaigns. This enhances user confidence, enables global participation through cryptocurrency, and significantly reduces platform fees through decentralization.

System Components Analyzed

Sprint Review 1: Topic Selection and Synopsis Submission
Day/Date:
• 15-06-25 – Topic Selection
• 19-06-25 – Synopsis Submission
Description:
The project was initiated with the topic "Chainfund: Blockchain-Based Crowdfunding dApp".
A detailed synopsis was prepared highlighting the integration of smart contracts, Web3 technologies, and blockchain-based crowdfunding mechanisms.
Modules Completed:
• Topic Approval
• Preliminary Research on Blockchain Crowdfunding Systems
• Synopsis Draft and Submission

Sprint Review 2: Title Approval, System Study, and Initial Design
Day/Date:
• 01-07-25 – Title Approval and System Study Initiation
• 06-07-25 – Module Identification and UI Design

Modules Completed:
• System Study Module: Analysis of blockchain crowdfunding systems and Web3 integration requirements.
• UI Design Module: Developed initial wireframes using React.js with Tailwind CSS, featuring wallet-connected user interface.
• Blockchain Architecture: Designed smart contract structure for campaign management and reward token distribution.
Description:
The sprint focused on understanding blockchain requirements, defining key features (campaign creation, donation system, reward tokens), and building the visual design structure for the Web3 interface.

Sprint Review 3: Analysis, Design, and Progressive Assessment
Day/Date:
• 18-07-25 – Progressive Assessment by PAB1
• 24-07-25 – Analysis and Smart Contract Development
• 03-08-25 – 25% Design Completion
Modules Completed:
• Smart Contract Module: Implemented Crowdfunding.sol and RewardToken.sol contracts using Solidity and OpenZeppelin standards.
• Web3 Integration Module: Developed ethers.js integration for wallet connection and blockchain interactions.
• Database Design Module: Set up PostgreSQL schemas for users, campaigns, donations, and blockchain transactions.

Description:
The backend Node.js/Express API service was connected to smart contracts for blockchain-based campaign management. MetaMask wallet integration enabled secure user authentication, allowing users to interact with campaigns through Web3 providers.

Sprint Review 4: Coding Phase Progress

Day/Date:
• 15-08-25 – Continued full-stack development
• 20-08-25 – Initial deployment to Sepolia testnet
• 28-08-25 – 50% coding completion

Modules Completed:
• Frontend Integration Module: Connected React frontend with backend APIs using Axios and Web3 hooks.
• Campaign Management Module: Implemented full campaign lifecycle from creation to completion with real-time status updates.
• Donation Processing Module: Built secure cryptocurrency donation system with transaction validation and reward token distribution.
Description:
System could create campaigns on blockchain, process donations through smart contracts, and display real-time campaign progress. Frontend displayed campaign cards with "Donate" and "View Details" options. The donation experience included wallet connection and transaction confirmation.

Sprint Review 5: Project Implementation, Testing, and Finalization
Day/Date:
• 05-09-25 – Continued testing and optimization
• 12-09-25 – 75% project completion
• 20-09-25 – Smart contract optimization and UI enhancement
• 28-09-25 – Documentation completed
• 05-10-25 – Final submission and PAB2 review
Modules Completed:
• Performance Optimization Module: Improved response time for blockchain queries and smart contract interactions.
• Testing Module: Verified backend API calls (campaign creation, donations, user management) and blockchain synchronization.
• Analytics Module: Added comprehensive dashboard with campaign metrics, donation tracking, and blockchain analytics.
• Deployment & Documentation: Finalized system documentation and deployment scripts for testnet integration.
Description:
All components — blockchain campaign management, Web3 donation processing, and real-time analytics — were successfully integrated. The final system delivers a seamless crowdfunding experience powered by blockchain technology, from campaign creation to fund distribution.
