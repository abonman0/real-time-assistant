## 1.3.1 Functional Requirements (FR)

**FR1** – The system shall allow users to securely create, log in, and manage their accounts. The user shall be able to enable two-factor authentication to enhance login security.

**FR2** – The system shall allow the user to try the site as a guest. Guest user session data (chat history) shall not be permanently stored.

**FR3** – The system shall display three different practice modes on the main page: **Daily Conversation**, **Job Interview**, and **Academic Instructor**.

**FR4** – The system shall provide real-time voice communication between the user and the AI speaking companion.

**FR5** – The system shall analyze the user’s speech in real-time to detect pronunciation, fluency, and grammar accuracy.

**FR6** – The system shall generate instant feedback on pronunciation, grammar, and vocabulary use, and this feedback history shall be recorded in the database.

**FR7** – The system shall allow users to replay their recorded conversations and notify users of their daily speaking streaks and progress milestones.

**FR8** – The system shall provide different practice modes based on user level (A1–C2) and purpose (academic, daily, interview). These modes shall include topic-based practice modules.

**FR9** – The system shall suggest corrective exercises based on detected weaknesses (e.g., mispronounced sounds).

**FR10** – The system shall allow users to take speaking tests and receive detailed scoring reports.

**FR11** – The system shall support AI voice responses with adjustable speed and accent options.

**FR12** – The system shall provide real-time text transcription of spoken dialogue.

**FR13** – The system shall integrate a vocabulary builder that saves new words learned during practice.

**FR14** – The system shall enable AI feedback through both text and voice formats.

**FR15** – The system shall allow users to adjust microphone sensitivity and audio settings.

**FR16** – The system shall automatically detect background noise and adjust clarity during calls.

**FR17** – The system shall store users’ speaking performance history over time.

**FR18** – The system shall allow users to switch between **free conversation** and **guided scenario** modes.

**FR19** – The system shall include a **Settings** button that, when clicked, displays a drop-up menu containing the following sections:

- Account Management
- Support Personalization
- Language and Security

**FR20** – During a call, the system shall display on-screen text of what the AI is saying in real time.

**FR21** – When a new chat with the AI begins, the system shall automatically send a greeting message, such as _“How are you?”_.

**FR22** – At the start of each chat, the system shall display predefined example questions as clickable buttons.

**FR23** – The system shall generate weekly and monthly progress reports based on stored performance data.

**FR24** – Users shall be able to view their progress reports and performance graphs in the **Reports** section.

---

## 1.3.2 Non-Functional Requirements (NFR)

**NFR1** – The site shall function properly on both desktop and mobile browsers.

**NFR2** – For password-change requests, the system shall send the new code within 3 minutes.

**NFR3** – AI calls shall generally last no more than 2 minutes.

**NFR4** – User passwords shall be stored hashed in the database.

**NFR5** – The system shall be served over HTTPS.

**NFR6** – The user interface shall be available in Turkish or English.

**NFR7** – The site shall at minimum be functional on the Chrome platform.

**NFR8** – All voice recordings, AI feedback, and analysis results shall be stored in the database, along with user profiles, session logs, progress data, and chat histories.
