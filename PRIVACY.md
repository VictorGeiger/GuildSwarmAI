# GuildSwarmAI privacy notice

Android beta 0.13.1 · 28 December 2026 · Maintained by Victor Geiger

## Before you send

GuildSwarmAI keeps a workspace on your device. Connecting an AI service can send data outside your phone. Check the provider and model for each crew member. Use sample data when testing and only share information you have permission to use.

| When you… | What happens |
| --- | --- |
| Check for updates | Startup and daily checks contact GitHub Releases, which receives network metadata such as your IP address. Disable automatic checks in Settings → Updates. Installation creates one private local recovery copy of projects without provider keys. It remains after cancelling installation or clearing projects, until the next upgrade replaces it or you clear app storage. |
| Set up a provider | The app encrypts saved provider credentials using Android Keystore. Browsing models or testing a connection contacts that service. |
| Chat, generate an image or run a workflow | The chosen service can receive your instructions, relevant conversation history, shared context and selected attachments. A work chat can include up to 20 recent messages. Later steps can send previous answers to another provider. Stopping cannot recall data already sent. |
| Choose Ollama | Requests go to the server you configure. Check who runs it and whether the selected model uses cloud services. |
| Select project files | Android grants access to the folder you select. Search runs on demand. Unless automatic inclusion is enabled, review matching excerpts and recipients before sending, or choose **Send without folder**. Replies can retain information from sources. Optional write access lets the app create or replace files. Save a separate copy before replacing anything. |
| Use calendar sources | Calendar read access lets the app query events from selected calendars and dates. Review event details before including them in prompts. |
| Dictate or enable reminders | Speech recognition may use your device’s configured online speech service. Notifications may appear on your lock screen. Android settings let you revoke these permissions. |

## Storage and deletion

Workspace data stays on the device until removed or app storage is cleared. Protect the device. Exported JSON backups contain readable workspace text and exclude saved provider keys. Clearing app storage can erase local work. It does not remove exported files, cloud copies, feedback or data held by providers. Manage those separately. Revoke provider keys with the issuing service when necessary.

Each provider controls its own retention, processing locations and use of submitted content. Check its privacy settings and terms before sending. A cloud folder can also sync changes to other devices.

## Feedback and contact

**Settings → Community → Give feedback** opens [Google Forms](https://docs.google.com/forms/d/e/1FAIpQLSeCtesQEr5V_4v5srHgDiAJKxalzmPhHZnWd6fVo9QtAD8afg/viewform). Victor Geiger uses submissions to investigate reports, improve the app and respond where contact details are supplied. Only include what is needed to reproduce the problem. Omit keys, private chats, calendar entries, personal documents and identifiable screenshots. Google processes form submissions under its [privacy policy](https://policies.google.com/privacy).

For a privacy question or a request to access, correct or delete feedback, use the same form. Include the approximate submission date and enough detail to locate the report. A response requires a way to contact you. Avoid posting private information on GitHub or Discord. You can also [raise a concern with the UK ICO](https://ico.org.uk/make-a-complaint/).

## Research, delegation and pairing

Agent skill settings are saved per project on this device. Allow once, allow for 24 hours or select full control until revoked. Check the agent and provider before allowing automatic sharing. Restoring a backup clears its permissions. Approved queries go to DuckDuckGo or Jina. Page retrieval sends the approved public URL to Jina. Check URLs for sensitive content. Approved excerpts, tasks and specialist replies may pass between configured model providers. Tool activity is saved in the conversation. Daily routines queue local tasks for review. Bridge pairing allows the paired phone to make model requests through the Windows PC. Keep pairing links private and revoke access on the PC when finished.
