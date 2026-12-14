# Notification setup

The app code now registers the FCM token after authentication, sends it to
`PUT /users/device-token`, handles token rotation, displays foreground pushes,
and opens the notification screen when a push contains `route=notifications`.

## Values/files that must be supplied outside the repository

### Android

1. Create a Firebase Android app with package `com.berohealthmobile20`.
2. Download `google-services.json` and place it at
   `android/app/google-services.json`.
3. Add the debug SHA-1 from `cd android; .\gradlew signingReport` to Firebase.
   Add the release keystore SHA-1 before publishing.
4. Enable Firebase Cloud Messaging.

### iOS

1. Set the production Bundle Identifier in Xcode.
2. Create the matching Firebase iOS app.
3. Download `GoogleService-Info.plist` and add it to the
   `BeroHealthMobile20` target in Xcode.
4. Enable Push Notifications and Background Modes / Remote notifications.
5. Upload the APNs key to Firebase Cloud Messaging.

### Environment

Copy `.env.example` to `.env` and set `API_BASE_URL` to the deployed API.
The backend must have `FIREBASE_SERVICE_ACCOUNT_JSON` configured in the HF
Space secrets. It must be the Firebase service account JSON for the same
project as the mobile app.

## Test flow

1. Build a native app; Metro-only/web builds cannot receive FCM pushes.
2. Log in and verify `users.device_token` is populated.
3. Trigger a backend notification or reminder.
4. Test foreground, background, killed-app, and tap-to-open behavior.

Push payloads should include a string data field such as:

```json
{ "route": "notifications", "type": "REMINDER" }
```
