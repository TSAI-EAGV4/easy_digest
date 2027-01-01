# EasyDigest Privacy Policy

**Effective date** January 1, 2027

EasyDigest is operated by Arjun Gupta. For privacy questions, support, or account deletion requests, contact [EasyDigest support](mailto:arjuntheprogrammer@gmail.com).

## Content you choose

EasyDigest reads the open page, selected text, PDF or available YouTube transcript when you use it on that content. It uses the page URL and title to identify the page and show links. EasyDigest sends the relevant content, your prompt and conversation context to the model provider you select, OpenAI or Anthropic, to generate the digest, answer or debate. When you ask a follow-up about a saved debate, that debate is included in the model context. The extension keeps its chat history in Chrome and sends the needed context with each request.

Your API key is saved in your Chrome profile. EasyDigest sends it to the selected model provider when testing the key or making a model request. Your model provider processes these requests under your account and its applicable terms. Your chosen model provider is the only external recipient of your model key.

The dedicated Chrome Web Store reviewer account can explicitly enable a limited model allowance. In that mode, EasyDigest receives the content and prompt needed for the request and forwards them to OpenAI on the reviewer’s behalf. EasyDigest records a request count to enforce the allowance and does not save the model request or response on its server. The reviewer’s results are stored in Chrome like other results.

Chrome stores settings, cached digests, chat history and saved debates on your device. Ask and Debate history and saved debates are scoped to the account that used them within that Chrome profile. They do not sync to another device. Delete individual items in Previous Digests, Previous Chats, or My Debates. Use Settings to clear caches and chats or remove your saved key. Removing the extension clears its browser-local storage. Delete any exported chat logs separately.

## Account, usage and research

An EasyDigest account is required for Ask and Debate. Digest works with a model key without an account. Google Firebase Authentication manages your email address, account identifier, verification status, sign-in credentials and session. Google sign-in may supply basic profile information to Firebase. Firebase handles email passwords and sends password reset or verification messages at your request.

EasyDigest stores your sign-in email in the Firestore account record. Authorized EasyDigest administrators use it to locate your account and its usage records for account management and support.

When you are signed in, EasyDigest stores daily totals for your account for opening the panel, viewing a digest, receiving an Ask or Debate answer, making web searches, and reading sources. The totals help EasyDigest understand feature usage and apply research allowances. Prompts, page text, page URLs, answers, and model keys are excluded from these records. Daily usage totals currently have no scheduled deletion. You can request deletion by contacting support.

## Optional Google Analytics

The Google Analytics switch is selected by default in EasyDigest Settings. Sharing starts after you choose **Start sharing**. You can turn the switch off at any time. When sharing is active, the hosted service sends Google Analytics fixed events for panel opens, digest views, Ask and Debate answers, web searches, and source reads. Events include a random, resettable Analytics identifier. EasyDigest saves your choice on the account so it applies across devices. Turning Analytics off stops new reporting and removes the identifier from the account. Turning it back on creates a new identifier.

Analytics events exclude your Firebase account ID, email, page addresses, page content, prompts, answers, saved debates, and model keys. EasyDigest disables advertising data use and personalized advertising in these requests. The Google Analytics choice is separate from the daily usage counts that EasyDigest keeps in Firestore. [Google’s privacy policy](https://policies.google.com/privacy)

## Optional performance metrics

While signed in, you can choose **Share performance metrics with EasyDigest** in the sharing prompt or Settings. EasyDigest uses these counts to improve speed and reduce model costs. The extension sends counts of views, reuse of saved results, model requests, and total, cached, and output tokens to EasyDigest on Google Cloud Run. The counts are grouped by feature, model provider, and Digest zoom level. EasyDigest does not send these metrics to Google Analytics.

Cloud Run checks your preference and stores app-wide daily totals in Firestore. The totals exclude account identifiers, article text, page addresses, prompts, answers, and model keys. Firestore stores your preference and a limited set of batch identifiers with your account to prevent duplicate uploads. You can turn sharing off in Settings at any time. Previously contributed counts remain in the aggregate totals.

## Web research and saved debates

When you use hosted research, EasyDigest sends your research query or source URL to its service on Google Cloud Run. The service may share that query or URL with Exa to find sources or retrieve their text. An EasyDigest account identifier lets the service apply your usage limits. EasyDigest validates quotes locally using retrieved source text and automatically saves new debates in your Chrome profile. The saved record includes the question, article title and URL, arguments, source links, and quotes. You can delete a saved debate from My Debates.

Google Cloud processes network requests and may retain operational data, such as request timestamps, response status and IP addresses, for service reliability and security. Google Cloud manages these logs separately from the daily usage totals in Firestore.

## Product feedback

Feedback is optional. When you submit it while signed in, EasyDigest sends your message to its service on Google Cloud Run. EasyDigest stores your sign-in email, message, submission time, extension version, account reference, and any category you choose in Firestore so authorized administrators can review your feedback and follow up. The form sends the text you enter and does not automatically attach the open page, your chat history, or your model key.

## Data controls

You can sign out in Settings, delete local history in Chrome, and remove your saved model key. Contact EasyDigest support to request deletion of your account and data stored by EasyDigest. We may ask you to verify that you own the account. Requests about data held by your model provider are handled through that provider.

EasyDigest uses information to provide, secure and maintain its reading features. It does not sell user data or use it for personalized advertising. EasyDigest's use of information received from Google APIs adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.
