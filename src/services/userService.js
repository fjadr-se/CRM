import { db } from "../config/firebase.js"

export async function findUserByUsername(username) {
  const snapshot = await db
    .collection("users")
    .where("username", "==", username)
    .limit(1)
    .get()

  if (snapshot.empty) return null

  const doc = snapshot.docs[0]

  return { id: doc.id, ...doc.data() }
}