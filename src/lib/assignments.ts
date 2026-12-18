import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";

export async function getAssignment(accessCode: string) {
  const code = accessCode.trim().toUpperCase();

  if (!code) {
    throw new Error("Please enter your access code.");
  }

  const assignmentRef = doc(db, "assignments", code);
  const assignmentSnap = await getDoc(assignmentRef);

  if (!assignmentSnap.exists()) {
    throw new Error("Invalid access code. Please check and try again.");
  }

  const data = assignmentSnap.data();

  return {
    studentName: data.studentName,
    recipientName: data.recipientName,
  };
}
