import Script from 'next/script';

export function PartnerBox() {
  return (
    <>
      <div className="mt-6" data-pactr-box="pk_vL2Q9zBthDl6GYDy" />
      <Script
        src="https://dev.pactr.co/embed/partners.js"
        strategy="afterInteractive"
      />
    </>
  );
}
