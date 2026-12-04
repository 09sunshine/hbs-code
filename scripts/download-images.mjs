import fs from "node:fs";
import path from "node:path";

// Curated high-res photos featuring Black entrepreneurs, founders, Haitian/Caribbean business professionals, and summit attendees
const images = {
  // 1. Networking / Signin visual: Black business leaders and entrepreneurs connecting
  "network.webp": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=1200&auto=format&fit=crop&q=85",
  
  // 2. Summit Event: Vibrant business conference hall with Black attendees and summit badges
  "event.webp": "https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&auto=format&fit=crop&q=85",
  
  // 3. Meeting: Black founders and executive team around conference table
  "meeting.webp": "https://images.unsplash.com/photo-1573496799652-408c2ac9fe98?w=1200&auto=format&fit=crop&q=85",
  
  // 4. Founder: Confident Black founder and entrepreneur in modern workspace
  "founder.webp": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1200&auto=format&fit=crop&q=85",
  
  // 5. Team: Talented Black tech and business team collaborating
  "team.webp": "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=85",
  
  // 6. Speaker: Charismatic Black keynote speaker addressing audience at business summit
  "speaker.webp": "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=1200&auto=format&fit=crop&q=85",
  
  // 7. Booth: Commercial showcase and trade exhibition with Black entrepreneurs
  "booth.webp": "https://images.unsplash.com/photo-1526628953301-3e589a6a8b74?w=1200&auto=format&fit=crop&q=85",
  
  // 8. Artisan: Black artisan craftsmanship, handmade goods and textiles
  "artisan.webp": "https://images.unsplash.com/photo-1607344645866-009c320c5ab8?w=1200&auto=format&fit=crop&q=85",
};

async function download() {
  const targetDir = path.resolve("frontend/public/images");
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const [filename, url] of Object.entries(images)) {
    console.log(`Downloading ${filename} from ${url}...`);
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      const dest = path.join(targetDir, filename);
      fs.writeFileSync(dest, buffer);
      console.log(`✅ Saved ${filename} (${buffer.length} bytes)`);
    } catch (err) {
      console.error(`❌ Failed to download ${filename}:`, err);
    }
  }
}

download().catch(console.error);

