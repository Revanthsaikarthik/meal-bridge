# Meal Bridge

Meal Bridge is a full-stack food donation platform built to connect donors, NGOs, and administrators in one workflow. The application supports food donation requests, NGO onboarding and approval, real-time chat, reward points, notifications, and platform-level administration through a React frontend and an Express/MongoDB backend.

This README is written for developers who want to set up, run, extend, or deploy the project without having to inspect the entire codebase first.

## What The Application Does

- Donors can register, log in, request donations, track donation history, and receive notifications.
- NGOs can apply to join the platform, manage their profile, view donation activity, and communicate with donors.
- Administrators can review users and NGOs, approve or block accounts, manage donations, view analytics, and maintain the rewards catalog.
- The system supports OTP-based flows for registration and password recovery.
- The app includes a chat experience for donor-to-NGO communication and a rewards system for engagement.

## Technology Stack

### Frontend

- React 18
- React Router
- Redux Toolkit
- Ant Design
- Framer Motion
- Leaflet / React Leaflet
- Axios

### Backend

- Node.js
- Express
- MongoDB
- Mongoose
- Socket.IO
- JWT authentication
- Multer file uploads
- Nodemailer for OTP and email notifications

### Supporting Libraries

- `moment` and `dayjs` for date handling
- `bcryptjs` for password hashing
- `cors` and `morgan` for API handling and logging
- `concurrently` and `nodemon` for local development workflows

## Repository Layout

The project is split into a backend at the repository root and a React client in `client/`.

```text
Meal-Bridge-main/
├── server.js
├── package.json
├── config/
├── controllers/
├── data/
├── middlewares/
├── models/
├── public/
├── routes/
├── utils/
└── client/
    ├── package.json
    ├── public/
    └── src/
```

### Important Backend Folders

- `config/` contains database connection logic.
- `controllers/` contains business logic for users, admins, NGOs, food donations, funds, chat, and rewards.
- `middlewares/` contains authentication and role-based guards.
- `models/` contains Mongoose schemas.
- `routes/` maps API endpoints to controllers.
- `utils/` contains email, OTP, and socket helpers.

### Important Frontend Folders

- `client/src/pages/` contains page-level screens.
- `client/src/components/` contains reusable UI building blocks.
- `client/src/redux/` contains global state management.
- `client/src/styles/` contains CSS files organized by screen or feature.
- `client/src/assets/` contains static images and icons.

## Prerequisites

Before running the project, make sure you have:

- Node.js 18 or newer
- npm 9 or newer
- A running MongoDB instance or MongoDB Atlas connection string
- SMTP credentials if you want OTP and email flows to work

## Environment Variables

Create a `.env` file in the project root. The backend reads these values at runtime.

### Required Variables

- `MONGO_URL`: MongoDB connection string
- `JWT_SECRET`: secret used to sign authentication tokens
- `SMTP_HOST`: SMTP server hostname
- `SMTP_PORT`: SMTP server port
- `SMTP_USER`: SMTP username
- `SMTP_PASS`: SMTP password
- `FROM_EMAIL`: sender email address

### Optional Variables

- `SMTP_SECURE`: set to `true` when using secure SMTP, typically port `465`
- `SMTP_NAME`: friendly display name used in outgoing emails
- `PORT`: backend port, defaults to `8080`
- `NODE_ENV`: set to `production` when serving the React build from Express

### Example `.env`

```env
MONGO_URL=mongodb://127.0.0.1:27017/mealbridge
JWT_SECRET=replace-with-a-long-random-string
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASS=your-app-password
FROM_EMAIL=your-email@example.com
SMTP_SECURE=false
SMTP_NAME=Meal Bridge
PORT=8080
NODE_ENV=development
```

## Installation

Install the backend dependencies from the repository root.

```bash
npm install
```

Install the frontend dependencies inside the client folder.

```bash
cd client
npm install
```

### Peer Dependency Note

The client may report a React peer dependency conflict during install because of the current package set. If that happens, install with:

```bash
cd client
npm install --legacy-peer-deps
```

## Local Development

There are two ways to run the app locally.

### Run Backend and Frontend Together

From the project root:

```bash
npm run dev
```

This runs the Express server and the React development server at the same time.

### Run Backend and Frontend Separately

Backend only:

```bash
npm run server
```

Frontend only:

```bash
cd client
npm start
```

### Default Local URLs

- Backend API: `http://localhost:8080`
- React app: `http://localhost:3000`

## Available Scripts

### Root Scripts

- `npm run dev`: starts backend and frontend together using `concurrently`
- `npm run server`: starts the backend with `nodemon`
- `npm run client`: starts the React app in development mode
- `npm run start`: starts the backend in production-style mode
- `npm run build`: installs client dependencies with `--legacy-peer-deps` and builds the React app for production

### Client Scripts

- `npm start`: starts the React development server
- `npm run build`: creates an optimized production build
- `npm test`: runs the React test runner
- `npm run eject`: exposes the underlying Create React App configuration

## Backend Architecture

The backend entrypoint is [`server.js`](server.js), which does the following:

1. Loads environment variables through `dotenv`.
2. Connects to MongoDB through `config/db.js`.
3. Sets up Express JSON parsing and request logging.
4. Mounts all API route modules.
5. Serves uploaded images from the `public/images` directory.
6. In production, serves the compiled React app from `client/build`.

The server listens on the configured `PORT`, or `8080` by default.

## API Route Overview

All APIs are mounted under `/api/v1`.

### User Routes

Mounted at `/api/v1/user`

- `POST /login`
- `POST /register`
- `POST /register/otp/request`
- `POST /register/otp/verify`
- `POST /register/otp/resend`
- `POST /forgot-password/otp/request`
- `POST /forgot-password/otp/check`
- `POST /forgot-password/otp/verify`
- `POST /forgot-password/reset`
- `POST /getUserData`
- `POST /apply-ngo`
- `GET /my-ngo-application`
- `GET /notifications`
- `PUT /notifications/:notificationId/read`
- `PUT /notifications/:notificationId/unread`
- `PUT /notifications/mark-all-read`
- `DELETE /notifications/delete-all`
- `DELETE /notifications/:notificationId`

### Admin Routes

Mounted at `/api/v1/admin`

- `GET /getAllUsers`
- `POST /registration-otp/generate`
- `GET /getAllngo`
- `PUT /block-user/:userId`
- `PUT /unblock-user/:userId`
- `PUT /changeNGOStatus/:id`
- `GET /donations`
- `GET /donations/date/:date`
- `GET /analytics`
- `PUT /add-reward-points/:userId`

### NGO Routes

Mounted at `/api/v1/ngo`

- `GET /public/approved`
- `GET /getAllNGOs`
- `POST /getNGOInfo`
- `POST /updateProfile`
- `POST /getNGOById`
- `POST /rate/:ngoId`
- `GET /analytics/dashboard`
- `GET /analytics/top-donors`
- `GET /analytics/donations-by-day`
- `GET /`
- `GET /:id`
- `PUT /status/:id`

### Food Donation Routes

Mounted at `/api/v1/food-donation`

- `POST /create`
- `GET /my-donations`
- `GET /my-active-donations`
- `GET /ngo-donations`
- `PUT /update/:donationId`
- `PUT /cancel/:donationId`
- `PUT /status/:donationId`
- `GET /:donationId`

### Chat Routes

Mounted at `/api/v1/chat`

- `POST /get-or-create`
- `GET /user/conversations`
- `GET /user/messages/:chatId`
- `GET /ngo/conversations`
- `GET /ngo/messages/:chatId`
- `POST /send`
- `POST /send-direct`
- `POST /mark-read`
- `POST /mark-delivered`
- `POST /update-last-seen`
- `GET /status/:chatId/:messageId`
- `GET /participants/:ngoId/:userId`
- `POST /archive`

### Reward Routes

Mounted at `/api/v1/rewards`

- `GET /catalog`
- `GET /popular`
- `POST /redeem`
- `GET /my`
- `GET /stats`
- `POST /admin/extend`
- `POST /admin/revoke`
- `POST /admin/create`
- `PUT /admin/update/:id`
- `DELETE /admin/delete/:id`
- `GET /admin/list`
- `GET /admin/stats`

### Fund Routes

Mounted at `/api/v1/funds`

- `POST /donate`
- `GET /my-donations`
- `GET /all`
- `GET /stats`

## File Uploads And Static Assets

- Uploaded reward catalog images are stored under `public/images/company-logo`.
- The backend serves uploaded assets from `/images`.
- Frontend assets live in `client/src/assets`.

## Authentication And Authorization

The application uses layered middleware:

- `authMiddleware` protects routes that require a signed-in user.
- `adminMiddleware` restricts routes to administrators.
- `ngoMiddleware` restricts routes to NGO accounts.

When adding new routes, make sure the correct middleware is attached before the controller.

## Production Build And Deployment

The root `build` script is designed for environments where the backend also serves the frontend:

```bash
npm run build
```

This command:

1. Installs client dependencies.
2. Uses `--legacy-peer-deps` for the client install step.
3. Builds the React app into `client/build`.

When `NODE_ENV=production`, `server.js` serves that build automatically.

## Troubleshooting

### `npm install` fails with peer dependency errors

Use the legacy peer dependency flag in the client:

```bash
cd client
npm install --legacy-peer-deps
```

### Backend cannot connect to MongoDB

- Confirm `MONGO_URL` is set correctly.
- Make sure MongoDB is reachable from your machine or deployment environment.
- Check the terminal for the `Mongodb Server Issue` log.

### OTP or email features do not work

- Verify all SMTP variables are set.
- Check whether your email provider requires an app password.
- Confirm `FROM_EMAIL` is not empty.

### Frontend starts but API calls fail

- Make sure the backend is running on `http://localhost:8080`.
- Check the proxy setting in `client/package.json`.
- Confirm your requests are hitting the `/api/v1` routes.

### Production app shows a blank page

- Ensure `npm run build` completed successfully.
- Confirm `client/build` exists.
- Set `NODE_ENV=production` when running the root server.

## Suggested Development Workflow

1. Start MongoDB.
2. Configure `.env`.
3. Run `npm install` at the root.
4. Run `cd client && npm install`.
5. Start the app with `npm run dev`.
6. Make backend or frontend changes.
7. Re-test the affected flow in the browser.

## Notes For Contributors

- Keep route names and middleware consistent with the existing structure.
- Prefer updating controllers instead of placing business logic directly inside route files.
- If you add a new frontend screen, keep styles close to the feature in `client/src/styles`.
- If you add new environment variables, document them here.

## License

This project is licensed under the MIT License.