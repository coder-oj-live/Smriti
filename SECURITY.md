# Security

Smriti is a hackathon prototype, not a medical device and not production-hardened.

- The Gemini/Groq keys used for caregiver summaries are `EXPO_PUBLIC_` keys and are
  bundled into the app. Never use paid or sensitive keys here.
- Family photos and session data are stored on-device (WatermelonDB/SQLite).
- Found a security issue? Please open a private security advisory on this repository
  (Security tab → Report a vulnerability) rather than a public issue.
