/* Chat settings.
   Empty url = the chat works on this device only (messages stay in this browser).
   For everyone to see the same messages, create a free Supabase project, run chat-setup.sql
   in its SQL editor, then paste the project URL and the anon public key below. */
window.CHAT_CONFIG = { url: "", anonKey: "", table: "messages" };
