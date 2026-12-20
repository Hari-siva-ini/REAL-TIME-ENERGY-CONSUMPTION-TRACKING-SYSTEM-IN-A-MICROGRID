// Alternative: Firebase Firestore setup
const admin = require('firebase-admin');

const serviceAccount = {
  // Add your Firebase service account key here
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://your-project.firebaseio.com"
});

const db = admin.firestore();

// Power data operations
const savePowerData = async (data) => {
  return await db.collection('powerData').add({
    ...data,
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });
};

const getPowerData = async (userId) => {
  const snapshot = await db.collection('powerData')
    .where('userId', '==', userId)
    .orderBy('timestamp', 'desc')
    .limit(100)
    .get();
  
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

module.exports = { db, savePowerData, getPowerData };