import ReviewConnectorPage from './review-connector-page';

export default function TrustpilotPage() {
  return (
    <ReviewConnectorPage
      connectorType="trustpilot"
      name="Trustpilot"
      description="Connect Trustpilot business profiles."
      entity="business"
      entityPlural="businesses"
      connectEndpoint="/api/connectors/trustpilot/connect"
      inputField="domain"
      inputHint="Paste a Trustpilot URL or domain to start syncing reviews."
      placeholder="e.g. www.wise.com or trustpilot.com/review/www.wise.com"
    />
  );
}
