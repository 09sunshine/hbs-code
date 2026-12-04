import { pool } from "../backend/dist/config/database.js";

async function cleanDummyEvents() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    console.log("Cleaning dummy events from database...");

    // Delete schedules, faqs, booths for seeded events
    await client.query(`DELETE FROM event_schedules WHERE event_id IN (SELECT id FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025'));`);
    await client.query(`DELETE FROM event_faqs WHERE event_id IN (SELECT id FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025'));`);
    await client.query(`DELETE FROM booth_reservations WHERE event_booth_id IN (SELECT id FROM event_booths WHERE event_id IN (SELECT id FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025')));`);
    await client.query(`DELETE FROM event_booths WHERE event_id IN (SELECT id FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025'));`);
    await client.query(`DELETE FROM ticket_types WHERE event_id IN (SELECT id FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025'));`);
    await client.query(`DELETE FROM tickets WHERE event_id IN (SELECT id FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025'));`);
    await client.query(`DELETE FROM events WHERE slug IN ('port-au-prince-2025', 'cap-haitien-2025');`);

    await client.query("COMMIT");
    console.log("✅ Dummy events removed successfully from Supabase.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Error cleaning dummy events:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

cleanDummyEvents();

