# MindWatch AI - Mental Health Analysis SaaS

MindWatch AI is a web application that leverages AI to analyze text (like social media posts or journals) for early signs of mental health distress, such as depression or anxiety.

## Prerequisites
- Node.js installed
- A Google Gemini API Key
- A Firebase Project (for Authentication and Firestore)

## Setup Instructions

1. **Install Dependencies**
   Run the following command in your terminal:
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   - Open the `.env` file in the root directory.
   - Replace `your_gemini_api_key_here` with your actual Google Gemini API key.

3. **Configure Firebase**
   - Go to the [Firebase Console](https://console.firebase.google.com/).
   - Create a new project.
   - Enable **Authentication** (Email/Password and Google Log-in).
   - Enable **Firestore Database** in Test Mode or configure proper security rules.
   - Go to Project Settings -> General -> Your Apps, and add a web app.
   - Copy the `firebaseConfig` object.
   - Open `public/js/firebase-config.js` and paste your config variables where indicated.

4. **Run the Application Locally**
   Start the backend server and serve the frontend:
   ```bash
   node server.js
   ```
   Open your browser to [http://localhost:3000](http://localhost:3000).

## Firebase Hosting (Optional)
To deploy the frontend to Firebase:
1. Run `npm install -g firebase-tools`
2. Run `firebase login`
3. Run `firebase init hosting` (Choose the `public` directory)
4. Run `firebase deploy`
Note: You will still need to run the Node.js server somewhere (like Render, Heroku) or convert the `server.js` logic to Firebase Cloud Functions if you want a 100% serverless deployment.
