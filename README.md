# SmartRecipe Backend

SmartRecipe Backend is a Node.js and Express API powering the SmartRecipe application. It connects to MongoDB for data persistence and uses xAI (Grok) to generate AI-powered recipe recommendations.

## Features

- **Robust REST API**: Built with Express and TypeScript.
- **AI Integration**: Recipe generation and recommendations using the xAI Grok API.
- **Database**: MongoDB integration via Mongoose.
- **Security & Best Practices**: Rate limiting, Helmet for HTTP headers, CORS configuration, and Better Auth for session management.

## Project Structure

- `src/controllers/` - Request handlers for the API routes.
- `src/models/` - Mongoose schemas for MongoDB collections.
- `src/routes/` - API route definitions (`/health`, `/recipes`, `/ai`, `/interactions`).
- `src/config/` - Environment variables and authentication setup.
- `src/middleware/` - Custom middleware (error handling, request logging).

## Prerequisites

- Node.js (v18 or higher recommended)
- MongoDB Cluster (or local MongoDB instance)
- xAI API Key

## Getting Started

1. **Clone and Install**
   ```bash
   cd smartrecipe-backend
   npm install
   ```
   *(Note: if you encounter peer dependency issues, run `npm install --legacy-peer-deps`)*

2. **Environment Setup**
   Copy `.env.example` to `.env` and fill in your variables:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGO_URI=your_mongodb_uri
   FRONTEND_ORIGIN=http://localhost:3000
   XAI_API_KEY=your_xai_api_key
   ```

3. **Running the Server**
   Start the development server with auto-reload:
   ```bash
   npm run dev
   ```
   
   To build and start for production:
   ```bash
   npm run build
   npm run start
   ```

## API Endpoints

- `GET /api/health` - Check API and Database health status.
- `GET /api/recipes` - Fetch paginated recipes (supports search, sort, and filtering).
- `GET /api/recipes/:id` - Fetch a single recipe by ID.
- `GET /api/ai/recommendations` - Get personalized AI recipe recommendations.
- `POST /api/ai/generate-recipe` - Generate a new recipe draft via AI.

## Testing

A custom `test-apis.js` script is available to quickly verify the endpoints.
```bash
node test-apis.js
```
