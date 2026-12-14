/**
 * The app's words, in both languages it speaks.
 *
 * One dictionary, keyed by a stable sectioned name (`nav.logs`, `form.save`),
 * with an English and an Indonesian string for every key. The type enforces
 * both locales exist for every key, and the completeness test fails the build
 * if a key is missing one or is an empty string — so a new screen cannot ship
 * half-translated.
 *
 * What is never in here, on purpose:
 * - log content the user wrote (never touched, never translated);
 * - pillar names (GYM, BUILD, STUDY, PRAY, REFLECT, LOVE, FAMILY stay as-is);
 * - the Master's lines (already Indonesian);
 * - the login/landing hero headline "If today fails, start AGAIN." (brand
 *   line, kept English);
 * - the Copilot draft itself (the model writes in the archive's log language,
 *   English — the panel chrome around it is translated, the draft is not).
 *
 * Locale resolution lives in `get-locale.ts` (server: cookie, then the
 * Accept-Language header). This module stays pure and framework-free so both
 * server components and client components can import it.
 */

export type Locale = "en" | "id";

export const LOCALES: readonly Locale[] = ["en", "id"] as const;

/** The cookie the toggle writes; the server reads it on every request. */
export const LOCALE_COOKIE = "again-locale";

/** The same choice, mirrored in localStorage for client-side reads. */
export const LOCALE_STORAGE_KEY = "again-locale";

export const DEFAULT_LOCALE: Locale = "en";

const dictionary = {
  // Navigation + app shell
  "nav.logs": { en: "Logs", id: "Catatan" },
  "nav.history": { en: "History", id: "Riwayat" },
  "nav.search": { en: "Search", id: "Cari" },
  "nav.insights": { en: "Insights", id: "Wawasan" },
  "nav.consistency": { en: "Consistency", id: "Konsistensi" },
  "nav.categories": { en: "Categories", id: "Kategori" },
  "nav.wallet": { en: "Wallet", id: "Dompet" },
  "nav.sections": { en: "Sections", id: "Bagian" },
  "nav.signOut": { en: "Sign out", id: "Keluar" },
  "nav.language": { en: "Language", id: "Bahasa" },

  // Landing page
  "home.enter": { en: "Enter", id: "Masuk" },
  "home.signIn": { en: "Sign in", id: "Masuk" },
  "home.tagline": {
    en: "A personal life tracker and a searchable archive of one honest life. Nothing to perform for. Nothing to prove.",
    id: "Pelacak hidup pribadi dan arsip yang bisa dicari dari satu hidup yang jujur. Bukan untuk dipamerkan. Bukan untuk dibuktikan.",
  },
  "home.corePillars": { en: "Core pillars", id: "Pilar utama" },
  "home.motto": {
    en: "Again. Repeat. Discipline.",
    id: "Lagi. Ulangi. Disiplin.",
  },

  // Auth
  "auth.heroOverline": { en: "Personal life archive", id: "Arsip hidup pribadi" },
  "auth.signInTitle": { en: "Sign in to continue.", id: "Masuk untuk melanjutkan." },
  "auth.signInSubtitle": {
    en: "Return to your daily ledger and searchable archive.",
    id: "Kembali ke catatan harian dan arsip yang bisa dicari.",
  },
  "auth.password": { en: "Password", id: "Kata sandi" },
  "auth.signIn": { en: "Sign in", id: "Masuk" },
  "auth.createAccount": { en: "Create account", id: "Buat akun" },
  "auth.working": { en: "Working…", id: "Memproses…" },
  "auth.noAccount": { en: "No account? Sign up", id: "Belum punya akun? Daftar" },
  "auth.haveAccount": { en: "Have an account? Sign in", id: "Sudah punya akun? Masuk" },
  "auth.accountCreated": {
    en: "Account created. Check your email to confirm your address before signing in.",
    id: "Akun dibuat. Periksa emailmu untuk mengonfirmasi alamat sebelum masuk.",
  },
  "auth.error.wrongCredentials": { en: "Wrong email or password.", id: "Email atau kata sandi salah." },
  "auth.error.emailNotConfirmed": {
    en: "Confirm your email address first. Check your inbox for the link.",
    id: "Konfirmasi dulu alamat emailmu. Periksa kotak masuk untuk tautannya.",
  },
  "auth.error.rateLimit": {
    en: "Too many attempts. Wait a minute and try again.",
    id: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
  },
  "auth.error.alreadyExists": {
    en: "That email already has an account. Sign in instead.",
    id: "Email itu sudah punya akun. Masuk saja.",
  },
  "auth.error.weakPassword": {
    en: "That password is too weak. Use at least 8 characters.",
    id: "Kata sandi itu terlalu lemah. Pakai minimal 8 karakter.",
  },
  "auth.error.network": {
    en: "Could not reach the server. Check your connection and try again.",
    id: "Tidak bisa menjangkau server. Periksa koneksimu lalu coba lagi.",
  },
  "auth.error.failed": { en: "Sign-in failed. Try again.", id: "Gagal masuk. Coba lagi." },

  // Logs list
  "logs.title": { en: "Logs", id: "Catatan" },
  "logs.intro": {
    en: "Everything you have written, newest first. Filter by pillar to see one part of your life at a time.",
    id: "Semua yang kamu tulis, yang terbaru dulu. Saring per pilar untuk melihat satu bagian hidupmu.",
  },
  "logs.addLog": { en: "Add log", id: "Tambah catatan" },
  "logs.filterByPillar": { en: "Filter by pillar", id: "Saring per pilar" },
  "logs.all": { en: "All", id: "Semua" },
  "logs.empty": { en: "Nothing logged yet.", id: "Belum ada catatan." },
  "logs.emptyPillar": {
    en: "No {pillar} logs yet.",
    id: "Belum ada catatan {pillar}.",
  },
  "logs.emptyBody": {
    en: "The archive starts with one honest entry. Whatever today looks like, it is worth writing down.",
    id: "Arsip dimulai dari satu entri yang jujur. Apa pun bentuk hari ini, layak ditulis.",
  },
  "logs.writeFirst": { en: "Write the first log", id: "Tulis catatan pertama" },

  // Log detail
  "logs.detail.title": { en: "Log", id: "Catatan" },
  "logs.detail.back": { en: "Back to logs", id: "Kembali ke catatan" },
  "logs.detail.written": { en: "Written", id: "Ditulis" },
  "logs.detail.changed": { en: "Changed", id: "Diubah" },
  "logs.detail.edit": { en: "Edit", id: "Ubah" },
  "logs.detail.delete": { en: "Delete", id: "Hapus" },
  "logs.detail.deleteConfirm": {
    en: "Delete this log for good?",
    id: "Hapus catatan ini selamanya?",
  },
  "logs.detail.deleteYes": { en: "Yes, delete", id: "Ya, hapus" },
  "logs.detail.deleting": { en: "Deleting…", id: "Menghapus…" },
  "logs.detail.keepIt": { en: "Keep it", id: "Pertahankan" },

  // New log
  "logs.new.title": { en: "New log", id: "Catatan baru" },
  "logs.new.overline": { en: "New entry", id: "Entri baru" },
  "logs.new.heading": { en: "Write it down.", id: "Tuliskan." },
  "logs.new.intro": {
    en: "A day and a note are enough. Pillars and categories are optional labels that help you find it again.",
    id: "Satu hari dan satu catatan sudah cukup. Pilar dan kategori adalah label opsional yang membantumu menemukannya lagi.",
  },
  "logs.new.submit": { en: "Save log", id: "Simpan catatan" },
  "logs.new.cancel": { en: "Back to logs", id: "Kembali ke catatan" },

  // Edit log
  "logs.edit.title": { en: "Edit log", id: "Ubah catatan" },
  "logs.edit.overline": { en: "Edit entry", id: "Ubah entri" },
  "logs.edit.heading": { en: "Correct the record.", id: "Perbaiki catatannya." },
  "logs.edit.intro": {
    en: "Change the day, the words, or the labels, then save. The entry keeps its place in the archive.",
    id: "Ubah harinya, kata-katanya, atau labelnya, lalu simpan. Entri tetap pada tempatnya di arsip.",
  },
  "logs.edit.submit": { en: "Save changes", id: "Simpan perubahan" },
  "logs.edit.cancel": { en: "Back to log", id: "Kembali ke catatan" },

  // Log form
  "form.day": { en: "Day", id: "Hari" },
  "form.pillar": { en: "Pillar", id: "Pilar" },
  "form.none": { en: "None", id: "Tidak ada" },
  "form.optional": { en: "Optional.", id: "Opsional." },
  "form.categories": { en: "Categories", id: "Kategori" },
  "form.noCategories": { en: "No categories yet.", id: "Belum ada kategori." },
  "form.newCategory": { en: "New category", id: "Kategori baru" },
  "form.newCategoryPlaceholder": {
    en: "Optional — created when you save",
    id: "Opsional — dibuat saat kamu menyimpan",
  },
  "form.title": { en: "Title", id: "Judul" },
  "form.titleOptional": { en: "Optional · {max} max", id: "Opsional · maks {max}" },
  "form.titlePlaceholder": {
    en: "A few words to find it later",
    id: "Beberapa kata untuk menemukannya nanti",
  },
  "form.note": { en: "Note", id: "Catatan" },
  "form.required": { en: "Required", id: "Wajib" },
  "form.notePlaceholder": {
    en: "What happened. No performance, no audience.",
    id: "Apa yang terjadi. Tanpa penampilan, tanpa penonton.",
  },
  "form.save": { en: "Save", id: "Simpan" },
  "form.saving": { en: "Saving…", id: "Menyimpan…" },
  "form.cancel": { en: "Cancel", id: "Batal" },
  "form.savingNote": {
    en: "Saving. Keep this page open.",
    id: "Menyimpan. Jangan tutup halaman ini.",
  },
  "form.error.day": { en: "Pick a real day.", id: "Pilih hari yang benar." },
  "form.error.pillar": {
    en: "That is not one of the seven pillars.",
    id: "Itu bukan salah satu dari tujuh pilar.",
  },
  "form.error.title": {
    en: "Keep the title under {max} characters.",
    id: "Judul maksimal {max} karakter.",
  },
  "form.error.bodyEmpty": {
    en: "Write something. An entry without words is not an entry.",
    id: "Tulis sesuatu. Entri tanpa kata bukan entri.",
  },
  "form.error.bodyLong": {
    en: "Keep the note under {max} characters.",
    id: "Catatan maksimal {max} karakter.",
  },
  "form.error.categoryName": {
    en: "Keep a category name under {max} characters.",
    id: "Nama kategori maksimal {max} karakter.",
  },
  "form.error.categoryInvalid": {
    en: "One of the selected categories is not valid.",
    id: "Salah satu kategori yang dipilih tidak valid.",
  },
  "form.error.save": {
    en: "The log could not be saved. Try again.",
    id: "Catatan tidak bisa disimpan. Coba lagi.",
  },
  "form.error.saveShort": {
    en: "The log could not be saved.",
    id: "Catatan tidak bisa disimpan.",
  },
  "form.error.notFound": {
    en: "That log could not be found.",
    id: "Catatan itu tidak ditemukan.",
  },
  "form.error.noLongerExists": {
    en: "That log no longer exists.",
    id: "Catatan itu sudah tidak ada.",
  },
  "form.error.categoriesUpdate": {
    en: "The categories could not be updated.",
    id: "Kategori tidak bisa diperbarui.",
  },
  "form.error.categoriesAttach": {
    en: "The log was saved, but its categories could not be attached.",
    id: "Catatan tersimpan, tapi kategorinya tidak bisa dipasang.",
  },
  "form.error.categoriesRead": {
    en: "Your categories could not be read.",
    id: "Kategorimu tidak bisa dibaca.",
  },
  "form.error.categoriesNotYours": {
    en: "One or more categories are not yours.",
    id: "Satu atau beberapa kategori bukan milikmu.",
  },
  "form.error.categoryNameNeeded": {
    en: "A category needs a name.",
    id: "Kategori perlu nama.",
  },
  "form.error.categoryCreate": {
    en: "That category could not be created.",
    id: "Kategori itu tidak bisa dibuat.",
  },

  // Copilot panel (the chrome around the draft; the draft itself stays English)
  "copilot.helpMeWrite": { en: "Help me write", id: "Bantu aku menulis" },
  "copilot.writing": { en: "Writing a draft…", id: "Menulis draf…" },
  "copilot.asking": {
    en: "Asking Copilot for a first draft.",
    id: "Meminta draf pertama ke Copilot.",
  },
  "copilot.error": {
    en: "Couldn't write a draft just now. Try again.",
    id: "Tidak bisa menulis draf sekarang. Coba lagi.",
  },
  "copilot.notConfigured": {
    en: "Copilot isn't configured yet — add GEMINI_API_KEY in Vercel.",
    id: "Copilot belum dikonfigurasi — tambahkan GEMINI_API_KEY di Vercel.",
  },
  "copilot.hint": {
    en: "Rough notes are enough. Copilot drafts; you decide.",
    id: "Catatan kasar saja cukup. Copilot yang membuat draf; kamu yang memutuskan.",
  },
  "copilot.draftTitle": {
    en: "A first draft — yours to keep or change",
    id: "Draf pertama — boleh disimpan atau diubah",
  },
  "copilot.suggestedTitle": { en: "Suggested title:", id: "Judul yang disarankan:" },
  "copilot.suggestedPillar": { en: "Suggested pillar:", id: "Pilar yang disarankan:" },
  "copilot.suggestedCategories": {
    en: "Suggested categories:",
    id: "Kategori yang disarankan:",
  },
  "copilot.questionsTitle": { en: "Something to sit with", id: "Untuk direnungkan" },
  "copilot.useDraft": { en: "Use this draft", id: "Pakai draf ini" },
  "copilot.rewrite": { en: "Rewrite", id: "Tulis ulang" },
  "copilot.dismiss": { en: "Dismiss", id: "Tutup" },
  "copilot.newMarker": { en: "new", id: "baru" },
  "copilot.removeCategory": { en: "Remove {name}", id: "Hapus {name}" },

  // Quick log
  "quick.title": { en: "Quick log", id: "Catat cepat" },
  "quick.done": { en: "Done", id: "Selesai" },
  "quick.open": { en: "Open quick log", id: "Buka catat cepat" },
  "quick.close": { en: "Close quick log", id: "Tutup catat cepat" },
  "quick.logButton": { en: "Log", id: "Catat" },
  "quick.dayLabel": { en: "Day", id: "Hari" },
  "quick.noteLabel": { en: "Note", id: "Catatan" },
  "quick.pillarLabel": { en: "Pillar", id: "Pilar" },
  "quick.placeholder": { en: "What happened.", id: "Apa yang terjadi." },
  "quick.save": { en: "Save log", id: "Simpan catatan" },
  "quick.saving": { en: "Saving…", id: "Menyimpan…" },
  "quick.fullForm": { en: "Full form", id: "Formulir lengkap" },
  "quick.keepOpen": { en: "Keep this page open.", id: "Jangan tutup halaman ini." },
  "quick.saveError": { en: "Could not save. Try again.", id: "Tidak bisa disimpan. Coba lagi." },

  // Export
  "export.label": { en: "Export", id: "Ekspor" },
  "export.preparing": { en: "Preparing export…", id: "Menyiapkan ekspor…" },
  "export.signInAgain": {
    en: "Sign in again to export.",
    id: "Masuk lagi untuk mengekspor.",
  },
  "export.failed": {
    en: "The archive could not be exported. Try again.",
    id: "Arsip tidak bisa diekspor. Coba lagi.",
  },
  "export.downloaded": { en: "Archive downloaded.", id: "Arsip terunduh." },

  // History
  "history.title": { en: "History", id: "Riwayat" },
  "history.overline": { en: "History", id: "Riwayat" },
  "history.intro": {
    en: "Every day of the month, with what you wrote on it. Pick a day to read it.",
    id: "Setiap hari dalam sebulan, dengan apa yang kamu tulis. Pilih satu hari untuk membacanya.",
  },
  "history.prevMonth": { en: "Previous month", id: "Bulan lalu" },
  "history.nextMonth": { en: "Next month", id: "Bulan depan" },
  "history.monthsNav": { en: "Months", id: "Bulan" },
  "history.thisMonth": { en: "This month", id: "Bulan ini" },
  "history.today": { en: "Today", id: "Hari ini" },
  "history.logThisDay": { en: "Log this day", id: "Catat hari ini" },
  "history.empty": { en: "No logs.", id: "Belum ada catatan." },
  "history.emptyOkay": { en: "That's okay.", id: "Tidak apa-apa." },
  "history.emptyAgain": { en: "AGAIN.", id: "LAGI." },
  "history.noLogs": { en: "no logs", id: "tidak ada catatan" },
  "history.logCount": { en: "{count} log", id: "{count} catatan" },
  "history.logsCount": { en: "{count} logs", id: "{count} catatan" },

  // Consistency
  "consistency.title": { en: "Consistency", id: "Konsistensi" },
  "consistency.overline": { en: "Consistency", id: "Konsistensi" },
  "consistency.heading": { en: "Keep showing up.", id: "Terus hadir." },
  "consistency.intro": {
    en: "Each square is one day; the darker it is, the more you wrote on it. Days that have not happened yet stay blank.",
    id: "Setiap kotak adalah satu hari; makin gelap, makin banyak yang kamu tulis. Hari yang belum terjadi tetap kosong.",
  },
  "consistency.logToday": { en: "Log today", id: "Catat hari ini" },
  "consistency.totals": { en: "Totals", id: "Total" },
  "consistency.currentStreak": { en: "Current streak", id: "Rangkaian saat ini" },
  "consistency.longestRun": { en: "Longest run", id: "Rangkaian terpanjang" },
  "consistency.daysLogged": { en: "Days logged", id: "Hari tercatat" },
  "consistency.thisMonth": { en: "This month", id: "Bulan ini" },
  "consistency.unitDays": { en: "days", id: "hari" },
  "consistency.unitOf": { en: "of {total}", id: "dari {total}" },
  "consistency.unitEntries": { en: "entries", id: "entri" },
  "consistency.unitEntriesLastMonth": {
    en: "entries · {count} last month",
    id: "entri · {count} bulan lalu",
  },
  "consistency.lastWeeks": { en: "Last {count} weeks", id: "{count} minggu terakhir" },
  "consistency.entriesWritten": {
    en: "{count} entry written",
    id: "{count} entri ditulis",
  },
  "consistency.entriesWrittenPlural": {
    en: "{count} entries written",
    id: "{count} entri ditulis",
  },
  "consistency.nothingToMeasure": {
    en: "Nothing to measure yet.",
    id: "Belum ada yang bisa diukur.",
  },
  "consistency.fewer": { en: "Fewer", id: "Lebih sedikit" },
  "consistency.more": { en: "More", id: "Lebih banyak" },
  "consistency.notYet": { en: "not yet", id: "belum" },
  "consistency.cellLogs": { en: "{count} log", id: "{count} catatan" },
  "consistency.cellLogsPlural": { en: "{count} logs", id: "{count} catatan" },
  "consistency.summary": {
    en: "Consistency over the last {days} days: {logged} days written, {entries} entries.",
    id: "Konsistensi {days} hari terakhir: {logged} hari tertulis, {entries} entri.",
  },

  // Insights
  "insights.title": { en: "Insights", id: "Wawasan" },
  "insights.overline": { en: "Insights", id: "Wawasan" },
  "insights.heading": { en: "The archive measured.", id: "Arsip yang terukur." },
  "insights.introEmpty": {
    en: "Patterns only appear once there is something to count. Nothing here is guessed; with no entries there is nothing to report.",
    id: "Pola baru muncul kalau ada yang bisa dihitung. Tidak ada yang ditebak di sini; kalau belum ada entri, tidak ada yang bisa dilaporkan.",
  },
  "insights.emptyBody": {
    en: "The first entry is the whole archive in miniature. Write it, and this page starts counting.",
    id: "Entri pertama adalah arsip kecil itu sendiri. Tulis, dan halaman ini mulai menghitung.",
  },
  "insights.writeFirst": { en: "Write the first log", id: "Tulis catatan pertama" },
  "insights.intro": {
    en: "What your own words say, counted honestly. Every number below comes from your logs and nothing else.",
    id: "Apa kata-katamu sendiri, dihitung dengan jujur. Setiap angka di bawah berasal dari catatanmu, dan bukan dari yang lain.",
  },
  "insights.daysLogged": { en: "Days logged", id: "Hari tercatat" },
  "insights.entries": { en: "Entries", id: "Entri" },
  "insights.entriesPerDay": { en: "Entries per day", id: "Entri per hari" },
  "insights.archiveSpan": { en: "Archive span", id: "Rentang arsip" },
  "insights.inWindow": { en: "in window", id: "dalam jendela" },
  "insights.whenYouWrite": { en: "when you write", id: "saat kamu menulis" },
  "insights.unitDays": { en: "days", id: "hari" },
  "insights.notEnough": {
    en: "Not enough to conclude yet",
    id: "Belum cukup untuk menyimpulkan",
  },
  "insights.notEnoughBody": {
    en: "You have written on {logged} of the {needed} days these patterns need. Write on {missing} more {dayWord} and the pillar, weekday and category patterns appear. Until then the numbers above are counts of your records, not claims about you.",
    id: "Kamu sudah menulis {logged} dari {needed} hari yang dibutuhkan pola-pola ini. Tulis {missing} {dayWord} lagi dan pola pilar, hari, dan kategori akan muncul. Sampai saat itu, angka di atas adalah hitungan catatanmu, bukan penilaian tentangmu.",
  },
  "insights.dayWord": { en: "day", id: "hari" },
  "insights.dayWordPlural": { en: "days", id: "hari" },
  "insights.pillarsHeading": {
    en: "Pillars — last {weeks} weeks",
    id: "Pilar — {weeks} minggu terakhir",
  },
  "insights.weekdaysHeading": { en: "When you write", id: "Kapan kamu menulis" },
  "insights.categoriesHeading": {
    en: "What you keep naming",
    id: "Yang terus kamu sebut",
  },
  "insights.noCategories": {
    en: "No categories yet. Name the things you come back to on the log form.",
    id: "Belum ada kategori. Beri nama hal-hal yang sering kamu sebut di formulir catatan.",
  },
  "insights.monthsHeading": { en: "Month by month", id: "Bulan demi bulan" },
  "insights.milestonesHeading": { en: "Milestones", id: "Tonggak" },
  "insights.pillarsAria": { en: "Pillars", id: "Pilar" },
  "insights.weekdaysAria": { en: "Weekdays", id: "Hari" },
  "insights.monthsAria": { en: "Months", id: "Bulan" },
  "insights.milestonesAria": { en: "Milestones", id: "Tonggak" },
  "insights.overallAria": { en: "Overall", id: "Keseluruhan" },
  "insights.milestonesIntro": {
    en: "Landmarks from your own archive — first entries, every hundredth, full weeks.",
    id: "Tanda dari arsipmu sendiri — entri pertama, setiap kelipatan seratus, minggu penuh.",
  },
  "insights.noMonths": { en: "No months yet.", id: "Belum ada bulan." },
  "insights.noneYet": { en: "None yet.", id: "Belum ada." },
  "insights.notLoggedYet": { en: "Not logged yet", id: "Belum tercatat" },
  "insights.entry": { en: "entry", id: "entri" },
  "insights.entriesWord": { en: "entries", id: "entri" },
  "insights.daysSuffix": { en: "d", id: "hr" },
  "insights.weekdayNone": { en: "none", id: "tidak ada" },
  "insights.weekdayLog": { en: "log", id: "catatan" },
  "insights.weekdayLogs": { en: "logs", id: "catatan" },
  "insights.weekdayDay": { en: "day", id: "hari" },
  "insights.weekdayDays": { en: "days", id: "hari" },
  "insights.milestoneFirst": { en: "First entry", id: "Entri pertama" },
  "insights.milestoneFirstMsg": { en: "The archive began.", id: "Arsip dimulai." },
  "insights.milestoneCount": { en: "{count} entries", id: "{count} entri" },
  "insights.milestoneCountMsg": { en: "You wrote {count}.", id: "Kamu menulis {count}." },
  "insights.milestoneWeek": { en: "A full week", id: "Satu minggu penuh" },
  "insights.milestoneWeekMsg": {
    en: "Every day of this week is in the archive.",
    id: "Setiap hari minggu ini ada di arsip.",
  },
  "insights.monthEntries": { en: "{count} entries", id: "{count} entri" },

  // Search
  "search.title": { en: "Search", id: "Cari" },
  "search.overline": { en: "Search", id: "Cari" },
  "search.heading": { en: "Find it again.", id: "Temukan lagi." },
  "search.intro": {
    en: "Every title and note you have written, searchable by its own words. The query stays in the address bar, so a search can be shared or bookmarked.",
    id: "Setiap judul dan catatan yang kamu tulis, bisa dicari dengan kata-katanya sendiri. Kueri tetap di bilah alamat, jadi pencarian bisa dibagikan atau disimpan.",
  },
  "search.label": { en: "Search the archive", id: "Cari di arsip" },
  "search.placeholder": {
    en: "A word, a phrase, a feeling",
    id: "Satu kata, frasa, atau perasaan",
  },
  "search.button": { en: "Search", id: "Cari" },
  "search.empty": {
    en: "Search your own words.",
    id: "Cari kata-katamu sendiri.",
  },
  "search.emptyBody": {
    en: "Titles and notes, from every day you have kept.",
    id: "Judul dan catatan, dari setiap hari yang kamu simpan.",
  },
  "search.noResults": {
    en: "Nothing matched {query}.",
    id: "Tidak ada yang cocok dengan {query}.",
  },
  "search.tryFewer": { en: "Try fewer words.", id: "Coba kata yang lebih sedikit." },
  "search.matches": { en: "{count} match", id: "{count} hasil" },
  "search.matchesPlural": { en: "{count} matches", id: "{count} hasil" },
  "search.truncated": {
    en: "Showing the most recent {count}. Narrow the search to see the rest.",
    id: "Menampilkan {count} terbaru. Persempit pencarian untuk melihat sisanya.",
  },

  // Categories
  "categories.title": { en: "Categories", id: "Kategori" },
  "categories.overline": { en: "Categories", id: "Kategori" },
  "categories.heading": { en: "Your own words for it.", id: "Kata-katamu sendiri." },
  "categories.intro": {
    en: "The labels you use to find things again. They belong to you alone, and removing one never removes a log.",
    id: "Label yang kamu pakai untuk menemukan sesuatu lagi. Label ini milikmu sendiri, dan menghapusnya tidak pernah menghapus catatan.",
  },
  "categories.newCategory": { en: "New category", id: "Kategori baru" },
  "categories.placeholder": {
    en: "Work, Health, Late nights",
    id: "Kerja, Kesehatan, Begadang",
  },
  "categories.add": { en: "Add", id: "Tambah" },
  "categories.adding": { en: "Adding…", id: "Menambahkan…" },
  "categories.empty": { en: "No categories yet.", id: "Belum ada kategori." },
  "categories.emptyBody": {
    en: "Name the things you keep coming back to.",
    id: "Beri nama hal-hal yang sering kamu sebut.",
  },
  "categories.rename": { en: "Rename", id: "Ubah nama" },
  "categories.delete": { en: "Delete", id: "Hapus" },
  "categories.save": { en: "Save", id: "Simpan" },
  "categories.saving": { en: "Saving…", id: "Menyimpan…" },
  "categories.keepName": { en: "Keep the name", id: "Pertahankan nama" },
  "categories.noLogsYet": { en: "No logs yet", id: "Belum ada catatan" },
  "categories.logCount": { en: "1 log", id: "1 catatan" },
  "categories.logsCount": { en: "{count} logs", id: "{count} catatan" },
  "categories.removeConfirm": {
    en: "Remove this category? No logs use it.",
    id: "Hapus kategori ini? Tidak ada catatan yang memakainya.",
  },
  "categories.removeConfirmOne": {
    en: "Remove this category? 1 log loses the tag, none is deleted.",
    id: "Hapus kategori ini? 1 catatan kehilangan labelnya, tidak ada yang dihapus.",
  },
  "categories.removeConfirmMany": {
    en: "Remove this category? {count} logs lose the tag, none are deleted.",
    id: "Hapus kategori ini? {count} catatan kehilangan labelnya, tidak ada yang dihapus.",
  },
  "categories.removeYes": { en: "Yes, remove", id: "Ya, hapus" },
  "categories.removing": { en: "Removing…", id: "Menghapus…" },
  "categories.keepIt": { en: "Keep it", id: "Pertahankan" },
  "categories.renameLabel": { en: "Rename {name}", id: "Ubah nama {name}" },
  "categories.error.nameNeeded": {
    en: "A category needs a name.",
    id: "Kategori perlu nama.",
  },
  "categories.error.nameLong": {
    en: "Keep a category name under {max} characters.",
    id: "Nama kategori maksimal {max} karakter.",
  },
  "categories.error.taken": {
    en: "You already have a category with that name.",
    id: "Kamu sudah punya kategori dengan nama itu.",
  },
  "categories.error.notFound": {
    en: "That category no longer exists.",
    id: "Kategori itu sudah tidak ada.",
  },
  "categories.error.create": {
    en: "That category could not be created. Try again.",
    id: "Kategori itu tidak bisa dibuat. Coba lagi.",
  },
  "categories.error.rename": {
    en: "That category could not be renamed. Try again.",
    id: "Kategori itu tidak bisa diubah namanya. Coba lagi.",
  },

  // Wallet (amounts stay "Rp" + dot separators in both languages; wallet
  // names and transaction categories/notes are the user's own words)
  "wallet.title": { en: "Wallet", id: "Dompet" },
  "wallet.overline": { en: "Money", id: "Uang" },
  "wallet.heading": { en: "Wallet.", id: "Dompet." },
  "wallet.intro": {
    en: "Where the money sits, and how it moves. Counted honestly, like the rest of the archive.",
    id: "Di mana uangmu berada, dan bagaimana ia bergerak. Dihitung jujur, seperti sisa arsip ini.",
  },
  "wallet.totalBalance": { en: "Total balance", id: "Total saldo" },
  "wallet.thisMonth": { en: "This month", id: "Bulan ini" },
  "wallet.monthSummary": {
    en: "{inAmount} in · {outAmount} out",
    id: "{inAmount} masuk · {outAmount} keluar",
  },
  "wallet.walletsHeading": { en: "Your wallets", id: "Dompetmu" },
  "wallet.recentHeading": {
    en: "Recent transactions",
    id: "Transaksi terakhir",
  },
  "wallet.addTransaction": {
    en: "+ Add transaction",
    id: "+ Tambah transaksi",
  },
  "wallet.addWallet": { en: "+ Add wallet", id: "+ Tambah dompet" },
  "wallet.empty": { en: "No wallets yet.", id: "Belum ada dompet." },
  "wallet.emptyBody": {
    en: "Add the first one — cash, a bank account, an e-wallet — and the money has a place to be counted.",
    id: "Tambahkan yang pertama — tunai, rekening bank, atau e-wallet — dan uangmu punya tempat untuk dihitung.",
  },
  "wallet.emptyCta": {
    en: "Add the first wallet",
    id: "Tambah dompet pertama",
  },
  "wallet.noTransactions": {
    en: "No transactions yet.",
    id: "Belum ada transaksi.",
  },
  "wallet.noTransactionsBody": {
    en: "Money in, money out, one honest line at a time.",
    id: "Uang masuk, uang keluar, satu baris jujur setiap kali.",
  },
  "wallet.kind.cash": { en: "Cash", id: "Tunai" },
  "wallet.kind.bank": { en: "Bank", id: "Bank" },
  "wallet.kind.ewallet": { en: "E-wallet", id: "E-wallet" },
  "wallet.kind.other": { en: "Other", id: "Lainnya" },
  "wallet.balanceOf": { en: "Balance of {name}", id: "Saldo {name}" },
  "wallet.delete": { en: "Delete", id: "Hapus" },
  "wallet.deleteWalletConfirm": {
    en: "Delete this wallet? Its transactions go with it.",
    id: "Hapus dompet ini? Transaksinya ikut terhapus.",
  },
  "wallet.deleteTransactionConfirm": {
    en: "Delete this transaction?",
    id: "Hapus transaksi ini?",
  },
  "wallet.deleteYes": { en: "Yes, delete", id: "Ya, hapus" },
  "wallet.deleting": { en: "Deleting…", id: "Menghapus…" },
  "wallet.keepIt": { en: "Keep it", id: "Pertahankan" },
  "wallet.back": { en: "Back to wallet", id: "Kembali ke dompet" },

  // New transaction
  "wallet.new.title": { en: "New transaction", id: "Transaksi baru" },
  "wallet.new.overline": { en: "Money in or out", id: "Uang masuk atau keluar" },
  "wallet.new.heading": { en: "Count it.", id: "Hitung." },
  "wallet.new.intro": {
    en: "One movement, one wallet, one day. The balance follows from the lines, never the other way around.",
    id: "Satu pergerakan, satu dompet, satu hari. Saldo mengikuti baris-barisnya, bukan sebaliknya.",
  },
  "wallet.new.submit": { en: "Save transaction", id: "Simpan transaksi" },
  "wallet.new.noWallets": {
    en: "Add a wallet first — a transaction needs somewhere to land.",
    id: "Tambahkan dompet dulu — transaksi butuh tempat mendarat.",
  },

  // New wallet
  "wallet.walletsNew.title": { en: "Add wallet", id: "Tambah dompet" },
  "wallet.walletsNew.overline": { en: "New wallet", id: "Dompet baru" },
  "wallet.walletsNew.heading": {
    en: "A place for money.",
    id: "Tempat untuk uang.",
  },
  "wallet.walletsNew.intro": {
    en: "Name it the way you say it. The opening balance is what is in it now; every movement after that is a transaction.",
    id: "Beri nama seperti kamu menyebutnya. Saldo awal adalah isinya sekarang; setiap pergerakan setelah itu adalah transaksi.",
  },
  "wallet.walletsNew.submit": { en: "Save wallet", id: "Simpan dompet" },

  // Wallet forms
  "wallet.form.type": { en: "Type", id: "Jenis" },
  "wallet.form.typeIn": { en: "In", id: "Masuk" },
  "wallet.form.typeOut": { en: "Out", id: "Keluar" },
  "wallet.form.amount": { en: "Amount", id: "Jumlah" },
  "wallet.form.amountHint": {
    en: "Rupiah, no decimals.",
    id: "Rupiah, tanpa desimal.",
  },
  "wallet.form.amountPlaceholder": { en: "380.000", id: "380.000" },
  "wallet.form.wallet": { en: "Wallet", id: "Dompet" },
  "wallet.form.category": { en: "Category", id: "Kategori" },
  "wallet.form.categoryPlaceholder": {
    en: "Optional — or pick one below",
    id: "Opsional — atau pilih di bawah",
  },
  "wallet.form.note": { en: "Note", id: "Catatan" },
  "wallet.form.notePlaceholder": {
    en: "What was it for",
    id: "Untuk apa",
  },
  "wallet.form.name": { en: "Name", id: "Nama" },
  "wallet.form.namePlaceholder": {
    en: "Cash, Mandiri, GoPay…",
    id: "Tunai, Mandiri, GoPay…",
  },
  "wallet.form.kind": { en: "Kind", id: "Jenis" },
  "wallet.form.openingBalance": {
    en: "Opening balance",
    id: "Saldo awal",
  },
  "wallet.form.openingHint": {
    en: "What is in it now. Zero is fine.",
    id: "Isinya sekarang. Nol juga boleh.",
  },

  // Suggested transaction categories (stored as picked, in the UI language)
  "wallet.suggest.gig": { en: "Gig", id: "Manggung" },
  "wallet.suggest.salary": { en: "Salary", id: "Gaji" },
  "wallet.suggest.transfer": { en: "Transfer", id: "Transfer" },
  "wallet.suggest.food": { en: "Food", id: "Makan" },
  "wallet.suggest.transport": { en: "Transport", id: "Transport" },
  "wallet.suggest.coffee": { en: "Coffee", id: "Kopi" },
  "wallet.suggest.shopping": { en: "Shopping", id: "Belanja" },
  "wallet.suggest.bills": { en: "Bills", id: "Tagihan" },
  "wallet.suggest.other": { en: "Other", id: "Lainnya" },

  // Wallet errors
  "wallet.error.amount": {
    en: "Enter an amount above zero.",
    id: "Masukkan jumlah di atas nol.",
  },
  "wallet.error.openingBalance": {
    en: "Enter the opening balance in whole rupiah, or leave it empty for zero.",
    id: "Masukkan saldo awal dalam rupiah utuh, atau kosongkan untuk nol.",
  },
  "wallet.error.nameNeeded": {
    en: "A wallet needs a name.",
    id: "Dompet perlu nama.",
  },
  "wallet.error.nameLong": {
    en: "Keep a wallet name under {max} characters.",
    id: "Nama dompet maksimal {max} karakter.",
  },
  "wallet.error.kind": {
    en: "Pick a kind of wallet.",
    id: "Pilih jenis dompet.",
  },
  "wallet.error.type": {
    en: "Money in or money out — pick one.",
    id: "Uang masuk atau uang keluar — pilih satu.",
  },
  "wallet.error.walletPick": { en: "Pick a wallet.", id: "Pilih dompet." },
  "wallet.error.walletNotFound": {
    en: "That wallet could not be found.",
    id: "Dompet itu tidak ditemukan.",
  },
  "wallet.error.categoryLong": {
    en: "Keep a category under {max} characters.",
    id: "Kategori maksimal {max} karakter.",
  },
  "wallet.error.noteLong": {
    en: "Keep the note under {max} characters.",
    id: "Catatan maksimal {max} karakter.",
  },
  "wallet.error.save": {
    en: "Could not be saved. Try again.",
    id: "Tidak bisa disimpan. Coba lagi.",
  },

  // Loading skeletons (transient, but the words on them are still words)
  "loading.logs": { en: "Loading logs…", id: "Memuat catatan…" },
  "loading.log": { en: "Loading log…", id: "Memuat catatan…" },
  "loading.history": { en: "Loading history calendar…", id: "Memuat kalender riwayat…" },
  "loading.consistency": { en: "Loading consistency data…", id: "Memuat data konsistensi…" },
  "loading.search": { en: "Loading search…", id: "Memuat pencarian…" },
  "loading.categories": { en: "Loading categories…", id: "Memuat kategori…" },
  "loading.insights": { en: "Loading insights…", id: "Memuat wawasan…" },
  "loading.wallet": { en: "Loading wallet…", id: "Memuat dompet…" },

  // Master card (the lines themselves stay Indonesian; only the chrome moves)
  "master.label": { en: "A word from the Master", id: "Sepatah kata dari Master" },
  "master.name": { en: "The Master", id: "Master" },
  "master.alt": {
    en: "The Master — an old hooded assassin, the keeper's teacher",
    id: "Master — pembunuh bertudung tua, guru penjaga arsip",
  },

  // Error + not found
  "error.overline": { en: "Something broke", id: "Ada yang rusak" },
  "error.heading": { en: "The archive would not load.", id: "Arsip tidak bisa dimuat." },
  "error.body": {
    en: "Nothing was changed or lost — a page that fails to read is not a page that writes.",
    id: "Tidak ada yang berubah atau hilang — halaman yang gagal membaca bukan halaman yang menulis.",
  },
  "error.bodySecond": {
    en: "This is usually the connection, not the data.",
    id: "Biasanya ini soal koneksi, bukan data.",
  },
  "error.retry": { en: "Try again", id: "Coba lagi" },
  "error.back": { en: "Back to logs", id: "Kembali ke catatan" },
  "error.reference": { en: "Reference {digest}", id: "Referensi {digest}" },
  "notfound.overline": { en: "Not found", id: "Tidak ditemukan" },
  "notfound.heading": { en: "Nothing here.", id: "Tidak ada apa-apa di sini." },
  "notfound.body": {
    en: "This entry is not in your archive. It may have been deleted, or the link may be old.",
    id: "Entri ini tidak ada di arsipmu. Mungkin sudah dihapus, atau tautannya sudah lama.",
  },
  "notfound.bodySecond": {
    en: "The rest of it is still where you left it.",
    id: "Sisanya masih di tempat kamu meninggalkannya.",
  },
  "notfound.back": { en: "Back to logs", id: "Kembali ke catatan" },
  "notfound.search": { en: "Search the archive", id: "Cari di arsip" },
} satisfies Record<string, Record<Locale, string>>;

export type DictKey = keyof typeof dictionary;

/** Every key in the dictionary, for the completeness test. */
export const DICT_KEYS = Object.keys(dictionary) as DictKey[];

/**
 * The string for `key` in `locale`, with `{name}` placeholders replaced from
 * `vars`. Unknown keys fall back to the key itself rather than throwing, so a
 * missing translation is visible on screen instead of crashing the page —
 * and the completeness test is what catches it first.
 */
export function t(
  locale: Locale,
  key: DictKey,
  vars?: Record<string, string | number>,
): string {
  const entry = dictionary[key];
  let text = entry?.[locale] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

/** A stored locale value, or null when it is absent or not a known locale. */
export function parseLocale(value: string | null | undefined): Locale | null {
  if (value === "en" || value === "id") {
    return value;
  }
  return null;
}

/**
 * First-visit default from an Accept-Language header (the server-side
 * equivalent of `navigator.language`): the first language range decides, and
 * Indonesian ("id", or the legacy code "in") wins over anything else.
 */
export function detectLocale(
  acceptLanguage: string | null | undefined,
): Locale {
  if (!acceptLanguage) {
    return DEFAULT_LOCALE;
  }
  const first = acceptLanguage.split(",")[0]?.trim().toLowerCase() ?? "";
  const tag = first.split(";")[0]?.trim() ?? "";
  const primary = tag.split("-")[0];
  return primary === "id" || primary === "in" ? "id" : DEFAULT_LOCALE;
}

/**
 * Persist a choice: the cookie is what the server reads on the next request
 * (so the page renders in the new language), localStorage mirrors it for
 * client-side reads. Safe to call in a browser only; guards keep it a no-op
 * anywhere else.
 */
export function writeLocaleChoice(locale: Locale): void {
  if (typeof document !== "undefined") {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  }
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    // Private mode and blocked storage: the cookie already carries the choice.
  }
}
