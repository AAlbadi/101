import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCPIv0b3IZHRL2mGwxDPaFwc8SfZl5-RfM",
  authDomain: "mirhal-marketplac.firebaseapp.com",
  projectId: "mirhal-marketplac",
  storageBucket: "mirhal-marketplac.firebasestorage.app",
  messagingSenderId: "371043899495",
  appId: "1:371043899495:web:f59ab5efbf96b8cdf29cc2",
  measurementId: "G-35VC37P3ED"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export default app;
