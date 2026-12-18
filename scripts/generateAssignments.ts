
const students: string[] = [
  "Alice",
  "Bob",
  "Charlie",
  "David",
  "Emma",
  "Frank",
];


import { randomInt } from "crypto";
import { readFileSync, writeFileSync } from "fs";
import path from "path";

import { cert, initializeApp } from "firebase-admin/app";
import {
  FieldValue,
  getFirestore,
} from "firebase-admin/firestore";

const COLLECTION = "assignments";
const CODE_LENGTH = 10;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const upload = process.argv.includes("--upload");

function validateStudents() {
  if (students.length < 2) {
    throw new Error("At least two students are required.");
  }

  const normalized = students.map(name => name.trim().toLowerCase());

  if (normalized.some(name => !name)) {
    throw new Error("Student names cannot be empty.");
  }

  if (new Set(normalized).size !== students.length) {
    throw new Error("Duplicate student names found.");
  }
}

function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function generateAssignments() {
  for (let attempt = 0; attempt < 10000; attempt++) {
    const shuffled = shuffle(students);

    const valid = students.every(
      (student, index) => student !== shuffled[index]
    );

    if (valid) {
      return students.map((student, index) => ({
        studentName: student,
        recipientName: shuffled[index],
      }));
    }
  }

  throw new Error("Could not generate valid assignments.");
}

function generateAccessCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)]
  ).join("");
}

async function main() {
  validateStudents();
  const assignments = generateAssignments();
  const usedCodes = new Set<string>();
  const records = assignments.map(assignment => {
    let accessCode: string;
    do {
      accessCode = generateAccessCode();
    } while (usedCodes.has(accessCode));
    usedCodes.add(accessCode);

    return {
      ...assignment,
      accessCode,
      hasSpun: false,
    };
  });

  const csv = [
    "Student Name,Access Code,Assigned Friend",
    ...records.map(record =>
      [
        record.studentName,
        record.accessCode,
        record.recipientName,
      ]
        .map(value => `"${value.replace(/"/g, '""')}"`)
        .join(",")
    ),
  ].join("\n");

  const outputPath = path.resolve(
    process.cwd(),
    "scripts/access-codes.csv"
  );

  writeFileSync(outputPath, csv);

  console.log("\nGenerated Secret Santa assignments:\n");

  records.forEach(record => {
    console.log(
      `${record.studentName} → ${record.recipientName}`
    );
  });

  console.log(`\nTotal students: ${records.length}`);
  console.log(`Access codes saved to: ${outputPath}`);

  if (!upload) {
    console.log("\nPreview only. Nothing uploaded to Firebase.");
    console.log("Use --upload when you are ready.");
    return;
  }

  const serviceAccountPath = path.resolve(
    process.cwd(),
    "scripts/serviceAccountKey.json"
  );

  const serviceAccount = JSON.parse(
    readFileSync(serviceAccountPath, "utf8")
  );

  initializeApp({
    credential: cert(serviceAccount),
  });

  const db = getFirestore();
  const collection = db.collection(COLLECTION);

  const existing = await collection.limit(1).get();

  if (!existing.empty) {
    throw new Error(
      "Assignments collection is not empty. Aborting upload."
    );
  }

  const batch = db.batch();

  records.forEach(record => {
    const docRef = collection.doc(record.accessCode);

    batch.set(docRef, {
      studentName: record.studentName,
      recipientName: record.recipientName,
      hasSpun: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  await batch.commit();

  console.log("\nSuccessfully uploaded all assignments!");
}

main().catch(error => {
  console.error("Error:", error);
  process.exit(1);
});

