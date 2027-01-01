# Chrome Web Store release

EasyDigest helps readers understand a page they choose by summarizing it, answering questions about it and comparing its claims with other sources.

## Set up the Store item

1. Enable two-step verification on the publisher account. Create and upload an initial Store draft for a new item. Chrome assigns the item ID during this upload. [Publishing steps](https://developer.chrome.com/docs/webstore/publish), [package requirements](https://developer.chrome.com/docs/webstore/prepare)
2. From the draft's **Package** tab, copy the **Item ID** and the contents of **View public key** as a single line without PEM markers. In the same Google Cloud project as Firebase Authentication, use the Google OAuth **Web application** client configured for Firebase's Google provider. Add `https://<item-id>.chromiumapp.org/google` to its authorized redirect URIs. Keep the existing Firebase redirect URI. Add `chrome-extension://<item-id>` to Firebase Authentication's authorized domains. Configure the OAuth audience and branding for external users. [Chrome identity redirects](https://developer.chrome.com/docs/extensions/reference/api/identity#getRedirectURL), [Google OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server), [Firebase extension setup](https://firebase.google.com/docs/auth/web/chrome-extension)
3. Verify the deployed Cloud Run HTTPS MCP endpoint, Google and email sign-in, isolated browser-local libraries, daily feature counters and research limits. Use the same Firebase project for the app configuration and server authentication.
4. Set the following public build configuration in `.env`, then run `npm run build:store`. The build uses the system `zip` utility and produces `easydigest-chrome-web-store.zip` with `manifest.json` at the archive root.

   | Variable | Value |
   | --- | --- |
   | `EASYDIGEST_STORE_EXTENSION_ID` | The dashboard item ID |
   | `EASYDIGEST_STORE_EXTENSION_PUBLIC_KEY` | The item's single-line public key |
   | `EASYDIGEST_GOOGLE_WEB_CLIENT_ID` | The public OAuth Web client ID configured for the Google account picker |
   | `EASYDIGEST_FIREBASE_CONFIG` | The public Firebase Web app configuration JSON |
   | `EASYDIGEST_HOSTED_MCP_URL` | The production Cloud Run URL with the `/mcp` path |

5. Unpack the Store ZIP and load it in a clean Chrome profile. Check its ID against the dashboard and test the flows below. Use this ZIP for the Store draft update. Increase the manifest version for later uploads. [Manifest key and extension ID](https://developer.chrome.com/docs/extensions/reference/manifest/key), [review process](https://developer.chrome.com/docs/webstore/review-process)

The development and test builds can contain API keys or local server tokens. Only the Store build is for the Chrome Web Store.

Set the same `EASYDIGEST_GOOGLE_WEB_CLIENT_ID` on Cloud Run. Add `GOOGLE_OAUTH_CLIENT_SECRET` to a numbered version of the existing `easy-digest-secret` JSON and preserve its other fields. Pin Cloud Run to that version. The server uses the exact allowed extension origin to choose the redirect URI. It exchanges the one-time code with Google and returns a Google ID token for Firebase Authentication. The Web client secret stays on the server.

From a clean Chrome profile, open **Sign in with Google** and confirm it offers **Use another account**. Choose a different Google account, verify the email in Settings, and check that the article tab regains focus. Also cancel the chooser once and verify that the extension stays signed out.

### Initial draft package

For a new item only, run this once from the repository on macOS or Linux. Upload the resulting `easydigest-store-draft.zip` to create the dashboard draft. The draft reserves the item ID and has no application code. Update it with the Store release ZIP before submitting for review.

```bash
draft_dir="$(mktemp -d)"
node --input-type=module - "$draft_dir" <<'NODE'
import { cp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const target = process.argv[2];
const { manifest_version, name, description, icons } = JSON.parse(await readFile('public/manifest.json', 'utf8'));
await cp('public/icons', join(target, 'icons'), { recursive: true });
await writeFile(join(target, 'manifest.json'), JSON.stringify({
  manifest_version, name, description, icons, version: '0.0.0.1',
}));
NODE
draft_zip="$PWD/easydigest-store-draft.zip"
(cd "$draft_dir" && zip -q -X -r "$draft_zip" manifest.json icons)
```

## Find an account in Firestore

In **easy_digest_users**, filter `email` by the exact sign-in email. Account documents use the Firebase Authentication user ID. The server records the email from the signed-in account alongside its usage and preference fields.

## Connect Google Analytics

Use the **Easy Digest Chrome Extension** web stream linked to the Easy Digest Firebase project. In Analytics, open the stream’s **Measurement Protocol API secrets** and have the property owner review the data collection acknowledgement. After acknowledgement, create an **Easy Digest Cloud Run** API secret for the stream. Store it with the Exa key in the `easy-digest-secret` Secret Manager entry as a JSON object with string fields `EXA_API_KEY` and `EASYDIGEST_GA_API_SECRET`. Grant the `easy-digest-runtime` service account Secret Accessor on that entry and run the Cloud Run service as that identity. [Measurement Protocol setup](https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events) · [Cloud Run secret configuration](https://docs.cloud.google.com/run/docs/configuring/services/secrets)

Configure these only on Cloud Run:

| Setting | Value |
| --- | --- |
| `EASYDIGEST_SECRETS` | The `easy-digest-secret` JSON value mounted as an environment variable. Pin a numbered version. |
| `EASYDIGEST_GA_MEASUREMENT_ID` | The linked web stream’s public measurement ID, set separately as a regular environment variable. |

Validate the six allowlisted events through Google’s validation endpoint before forwarding any production data. These events support feature counts in the Events report. The extension does not supply page-view, session attribution, or engagement-time data. After saving a key and signing in, check that an account without a preference can choose **Start sharing** or **Not now**. Check that consenting sends the expected events and that declining or switching it off stops new events without disabling EasyDigest or resetting Firestore research allowances. [Validate Measurement Protocol events](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events)

## Enable reviewer model access

Set `EASYDIGEST_REVIEWER_UID` on Cloud Run to the Firebase UID of the dedicated verified email-and-password reviewer account. Add `OPENAI_API_KEY` to a new version of the existing `easy-digest-secret` JSON while preserving its current fields, and pin Cloud Run to that version. The hosted endpoint verifies the Firebase account, fixes the model to GPT-6 Luna, bounds each request, and reserves from a lifetime allowance of 60 calls before contacting OpenAI. The Chrome package and private test instructions use the EasyDigest login only.

## Complete the dashboard

- **Store listing.** Explain that using EasyDigest sends the content of the selected page or document and the user's question to their selected model provider. Explain that the user brings an OpenAI or Anthropic API key and pays that provider's usage charges. Describe account sign-in for Ask and Debate, per-account daily feature counts, optional Google Analytics, and what web research sends to EasyDigest and Exa.
- **Graphics.** Use the existing [128 × 128 icon](../public/icons/icon-128.png) and capture at least one screenshot of the tested release at 1280 × 800 or 640 × 400. The demo video is optional. [Listing asset requirements](https://developer.chrome.com/docs/webstore/cws-dashboard-listing)
- **Privacy practices.** Use the [published EasyDigest privacy policy](https://arjuntheprogrammer.github.io/easy_digest/privacy.html) and check it against the release behavior. Review the dashboard categories for identifying information, authentication information, website content, active-page URLs and usage. Confirm exactly what ends up in operational logs. Describe Firebase Authentication, the model providers, Cloud Run and Firestore, Exa, and the optional Google Analytics events. Verify that the onboarding disclosures appear before users send page content, authenticate or start hosted research. [Privacy dashboard](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [user data policy](https://developer.chrome.com/docs/webstore/program-policies/policies/#protecting-user-privacy)
- **Remote code.** The Store package renders saved debates from Chrome storage with bundled JavaScript. The hosted service provides search results and source text. Check the complete package and dependencies before completing the remote code declaration in the dashboard. [Remote hosted code guidance](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- **Test instructions.** Use the dashboard's private test-instructions fields. Supply the dedicated verified EasyDigest test account. With reviewer model access enabled on Cloud Run, open EasyDigest on an article, select **Settings**, then sign in and select **Continue with reviewer access**. Select **Digest** to test the default model without a provider key. Disable the reviewer account and clear the Cloud Run reviewer configuration after review. [Review access instructions](https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions)
- **Distribution.** Choose Public when ready for anyone to find the item. Review the selected regions. [Distribution settings](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution)

### Permission justifications

| Permission | What EasyDigest does with it |
| --- | --- |
| `activeTab` and `scripting` | Read and show the panel on the tab the user invokes using the toolbar, shortcut or context menu. |
| `contextMenus` | Offer the page and selected-text Ask actions. |
| `sidePanel` | Open EasyDigest account and model settings alongside the current tab. |
| `storage` and `unlimitedStorage` | Remember app settings, preserve browser-local digest and chat history and store the information needed to resume a session. |
| `identity` | Start Google sign-in when requested by the user. |
| OpenAI and Anthropic hosts | Send model requests and test the API key the user provided. |
| Firebase Identity Toolkit and Secure Token hosts | Sign in, verify email, reset passwords and refresh the Firebase session. |
| Cloud Run host | Complete Google sign-in, request web research, enforce usage limits, and report signed-in feature counts. |
| `file:///*` | Open the PDF the user invokes after separately enabling Chrome's Allow access to file URLs setting. [Chrome file access](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions#allow-access) |

`debate.html` is web accessible because the extension embeds its renderer on the user's selected site. The renderer uses the extension origin, demands a short-lived grant from the extension and receives data directly from the service worker.

`setup.html` opens account and model settings inside the EasyDigest reader. It requires a single-use grant for the active tab before rendering a form. Credential requests go directly to the extension worker from the authorized extension document.

## Reviewer smoke test

1. Install in a fresh Chrome profile. Open EasyDigest on an article, choose **Set up EasyDigest**, check the defaults, enter a model key, and select **Test and save key**. Confirm that a successful check returns to Digest while signed out.
2. Open a public article and invoke the toolbar button. Generate a Digest and change the zoom level while signed out. Confirm Ask and Debate show a sign-in prompt. Restart Chrome and verify the model key still works.
3. Open Debate in a verified account. Ask a Debate question and check that it saves after its quotes pass validation. Reopen it from My Debates, check the source links, and ask a read-only follow-up about one of the arguments.
4. Verify the Google sign-in path, and check that a distinct account cannot access the first account's local saved debate. Check that signing in to the same account in a different Chrome profile shows no saved debates. With a test account close to its limit, verify that hosted research stops at the limit and that page-only Ask still works.
5. Check that the account’s daily usage document records feature totals. Sign out and verify reopening the panel still gives access to Digest while Ask and Debate require sign-in. Sign back in, delete the saved debate from My Debates, and confirm it disappears. Remove the saved model key and check that the next model action asks for it.
