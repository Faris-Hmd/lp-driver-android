import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyACa5a0MmohKo2h4-fN2ffnl7BlgLDr4iQ",
  authDomain: "sudan-pc-shop.firebaseapp.com",
  projectId: "sudan-pc-shop",
  storageBucket: "sudan-pc-shop.firebasestorage.app",
  messagingSenderId: "170352568774",
  appId: "1:170352568774:web:621c05df397bc057832ac7",
  measurementId: "G-4H5XTW59TM"
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);

export const driversRef = collection(db, "drivers");
export const ordersRef = collection(db, "orders");
