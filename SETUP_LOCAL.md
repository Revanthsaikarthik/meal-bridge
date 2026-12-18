# Meal Bridge - Local Setup

## 1. Configure MongoDB

A root `.env` file is included with a local MongoDB URL:

```env
MONGO_URL=mongodb://127.0.0.1:27017/mealbridge
NODE_ENV=development
PORT=8080
```

This works only if MongoDB Community Server is installed and running on your computer.

If you use MongoDB Atlas instead, replace `MONGO_URL` with your Atlas connection string. Keep the connection string private and do not commit real credentials to a public repository.

## 2. Install backend dependencies

Run these commands from the project root (`mealbridge-main`):

```bash
npm install
```

## 3. Install frontend dependencies

```bash
cd client
npm install
cd ..
```

If the terminal says `react-scripts is not recognized`, the frontend dependencies have not been installed correctly. Run `npm install` inside `client`, then retry.

## 4. Start the application

From the project root:

```bash
npm run dev
```

The backend runs on port 8080 and the React development server normally runs on port 3000.
