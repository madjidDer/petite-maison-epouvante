const { Client } = require("pg");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

async function migrer() {
  const db = new Client();
  await db.connect();
  try {
    await db.query(readFileSync(join(__dirname, "001-annonces.sql"), "utf8"));
  } finally {
    await db.end();
  }
}

migrer().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
