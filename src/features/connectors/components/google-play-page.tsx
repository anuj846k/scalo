import ReviewConnectorPage from './review-connector-page';

export default function GooglePlayPage() {
  return (
    <ReviewConnectorPage
      connectorType="google_play"
      name="Google Play"
      description="Connect Android apps from Google Play."
      entity="app"
      entityPlural="apps"
      connectEndpoint="/api/connectors/google-play/connect"
      inputField="app"
      inputHint="Paste a Google Play URL or app ID to sync US English reviews."
      placeholder="e.g. org.telegram.messenger"
    />
  );
}
