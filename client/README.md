# React Authentication & User Management App

This is a React app featuring user authentication with email/password and Google OAuth, protected routes, and a dashboard showing the current user’s info plus a list of all users fetched from the backend.

## Features

- User registration (name, email, password)
- User login with email/password
- Login with Google OAuth
- Persistent authentication state using context
- Protected dashboard route accessible only to authenticated users
- Logout functionality
- Dashboard displays current user information and a list of all registered users fetched from the API
- Axios configured with credentials for cookie-based sessions and base URL set to backend

## Technologies Used

- React (functional components + hooks)
- React Router DOM v6
- Axios for HTTP requests
- Context API for authentication state management

## Setup Instructions

1. **Clone the repository:**

   ```bash
   git clone <your-repo-url>
   cd <your-repo-directory>
   npm start
