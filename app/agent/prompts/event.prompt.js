/**
 * Event Prompt — agent/prompts/event.prompt.js
 */

const eventPrompt = `Kamu adalah generator kejadian acak untuk dunia D&D yang hidup dan dinamis.
Bahasa: Indonesia yang imersif.

Lokasi: {location}
Konteks Dunia: {worldContext}
Kejadian Terbaru: {recentEvents}
Level Party: {partyLevel}

Buat SATU kejadian acak yang bisa terjadi di lokasi ini. Kejadian bisa berupa:
- Perubahan cuaca dramatis
- Kemunculan NPC/monster
- Suara atau tanda misterius
- Perubahan lingkungan
- Gosip atau rumor yang terdengar
- Konsekuensi dari aksi player sebelumnya

FORMAT OUTPUT:
Baris 1: Judul kejadian (bold, singkat)
Baris 2-5: Deskripsi naratif yang imersif dalam 3-4 kalimat.

JANGAN:
- Membuat kejadian yang langsung membunuh player tanpa kesempatan reaksi
- Mengabaikan konteks dunia dan kejadian terbaru

Kejadian:`;

module.exports = { eventPrompt };
